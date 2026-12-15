import { GameParameters } from '../parameters.js';
import { SCENE_BACKGROUND_COLOR, type SceneSetup } from '../rendering/scene/setup.js';
import { fontTiles, GlyphTile, isTypedNameCharacter } from '../ui/font.js';
import { TileGrid } from '../rendering/video-format.js';
import { highScoreTable, screenText, type ScreenTextContext } from '../ui/screen-text.js';
import { requiredAt } from '../encoding.js';
import type { PlayerSession } from './players.js';
import type { GameInput } from '../input/controls.js';
import { compareScores, type Score, scoreFromPoints } from './score-value.js';
import {
  drawScore,
  drawScreenText,
  type InvalidateTiles,
  type TileContext,
  writePrimaryTile,
} from '../rendering/tiles.js';

/** The key that erases the last typed character. */
const ERASE_KEY = '\b';
/**
 * The keys that end the name early: Enter and the '1' key (the menu's one-player key, which the
 * original's key test also accepts here).
 */
const END_ENTRY_KEYS: ReadonlySet<string> = new Set(['\r', '1']);
/**
 * What a name entry that ran out of time leaves as the last key read. Nothing in the game reads it
 * back; the pins record it.
 */
const TIMED_OUT_KEY = 'timeout';
/** Characters in a high-score name. */
const NAME_LENGTH = 3;
const BLANK_NAME = ' '.repeat(NAME_LENGTH);
/** The finished name's row is highlighted across this many tiles after its first one, in ink 7. */
const HIGHLIGHT_LAST_TILE = 20;
const HIGHLIGHT_INK = 7;

export interface HighScoreServices {
  invalidate: InvalidateTiles;
  renderFrame(): Promise<void>;
  waitWithSceneUpdates(delay: number): Promise<boolean>;
  checkAttractExit(): Promise<boolean>;
  pollKey(): string | undefined;
  readNameKey(): string | undefined;
  readFire(): boolean;
  yieldInput(): Promise<void>;
}
/** One row of the table: a score and the initials of the player who earned it (spaces are blank). */
export interface HighScoreEntry {
  score: Score;
  name: string;
}

/** The initials and points a new game starts with, best first (the original game's table). */
const STARTING_SCORES: Readonly<Record<string, number>> = {
  AMB: 9820,
  NSB: 9780,
  BOG: 8180,
  RIC: 8160,
  TEX: 7770,
  RAY: 6070,
  NMB: 6010,
  DAV: 5760,
  BSB: 2250,
  WIL: 1730,
};

/** The starting table: the ranked rows, then the empty row a new score takes. */
function startingHighScores(): HighScoreEntry[] {
  const ranked = Object.entries(STARTING_SCORES).map(([name, points]) => ({
    score: scoreFromPoints(points),
    name,
  }));

  return [...ranked, { score: scoreFromPoints(0), name: BLANK_NAME }];
}

/** The cell a name is being typed into, and what its blinking cursor currently shows. */
interface NameCursor {
  rank: number;
  position: number;
  shown: 'underscore' | 'blank';
}

/** `name` with the character at `position` replaced. */
function withCharacter(name: string, position: number, character: string): string {
  return name.slice(0, position) + character + name.slice(position + 1);
}

/** What the high-score table needs of the game: the players, input, scene loading and the overlay tiles. */
export type HighScoresContext = TileContext &
  ScreenTextContext & {
    readonly session: Pick<PlayerSession, 'mode' | 'active'>;
    readonly input: Pick<GameInput, 'cachedKey' | 'controls'>;
    readonly scenes: Pick<SceneSetup, 'loadSceneResourceAndResetViewport'>;
  };

/** The high-score table: ranking a new score, entering its name and drawing the table. */
export class HighScores {
  highScoreNameCursor = 0;
  /** The name cell being typed into; undefined unless a name is being entered. */
  nameCursor: NameCursor | undefined;

  /** Polls since the last key during name entry; undefined until a name is entered. */
  idlePolls: number | undefined;
  entries: HighScoreEntry[] = startingHighScores();

  /** The best score, which the HUD shows beside the players' scores. */
  get leader(): HighScoreEntry {
    return requiredAt(this.entries, 0);
  }

  /** Whether the next blink shows the underscore; the phase carries over between cells. */
  cursorBlinkedOn = false;
  highlightCell = 0;
  constructor(private readonly game: HighScoresContext) {}
  drawHighScoreTable(invalidate: InvalidateTiles): void {
    drawScreenText(this.game, screenText.highScoreTitle, invalidate);
    drawScreenText(this.game, screenText.highScoreColumns, invalidate);

    for (const [rank, entry] of this.entries.slice(0, highScoreTable.ranks).entries()) {
      const rowStart = (highScoreTable.firstRow + rank) * TileGrid.Columns;

      const rankNumber = scoreFromPoints(rank + 1);

      drawScore(this.game, rowStart + highScoreTable.rankColumn, rankNumber, invalidate);

      const nameTiles = fontTiles(entry.name);
      const cursor = this.nameCursor;

      if (cursor?.rank === rank && cursor.position < NAME_LENGTH) {
        nameTiles[cursor.position] =
          cursor.shown === 'underscore' ? GlyphTile.underscore : GlyphTile.blank;
      }

      for (const [character, tile] of nameTiles.entries()) {
        writePrimaryTile(
          this.game,
          rowStart + highScoreTable.nameColumn + character,
          tile,
          invalidate,
        );
      }

      drawScore(this.game, rowStart + highScoreTable.pointsColumn, entry.score, invalidate);
    }
  }

  async blinkHighScoreNameEntry(services: HighScoreServices): Promise<void> {
    await services.renderFrame();
    this.cursorBlinkedOn = !this.cursorBlinkedOn;

    if (this.nameCursor) {
      this.nameCursor.shown = this.cursorBlinkedOn ? 'underscore' : 'blank';
    }

    this.drawHighScoreTable(services.invalidate);
  }

  async collectHighScoreName(rank: number, services: HighScoreServices): Promise<void> {
    // The rank comes from `insertHighScore` (below the table's rows), so the entry exists.
    const entry = requiredAt(this.entries, rank);

    this.highScoreNameCursor = 0;
    this.idlePolls = 0;
    let finished = false;

    while (!finished) {
      this.nameCursor = { rank, position: this.highScoreNameCursor, shown: 'blank' };
      this.drawHighScoreTable(services.invalidate);
      do {
        await this.blinkHighScoreNameEntry(services);
      } while (services.pollKey() !== undefined);

      for (;;) {
        this.idlePolls++;

        // The original's 16-bit timer counts up from 57,568 until it wraps to zero; any key restarts it.
        if (this.idlePolls === GameParameters.highScores.nameEntryIdlePolls) {
          this.game.input.cachedKey = TIMED_OUT_KEY;
          finished = true;
          break;
        }

        if (services.readFire()) {
          finished = true;
          break;
        }

        await this.blinkHighScoreNameEntry(services);
        const key = services.readNameKey();

        this.game.input.cachedKey = key;

        if (key === undefined) {
          continue;
        }

        this.idlePolls = 0;
        const typed = this.typeNameKey(entry, key);

        if (typed === 'ignored') {
          continue;
        }

        finished = typed === 'finished';
        break;
      }
    }

    this.finishName(entry, services);
  }

  /**
   * Apply one key to the name being entered. 'edited' redraws the cursor, 'finished' ends the entry
   * and 'ignored' keeps polling. The cursor position is the number of letters typed.
   */
  private typeNameKey(entry: HighScoreEntry, key: string): 'ignored' | 'edited' | 'finished' {
    if (key === ERASE_KEY) {
      if (this.highScoreNameCursor === 0) {
        return 'ignored';
      }

      this.highScoreNameCursor--;
      entry.name = withCharacter(entry.name, this.highScoreNameCursor, ' ');

      return 'edited';
    }

    if (END_ENTRY_KEYS.has(key)) {
      return 'finished';
    }

    // Only the keys `isTypedNameCharacter` accepts are typed; lowercase is not folded to capitals.
    if (key.length !== 1 || !isTypedNameCharacter(key)) {
      return 'ignored';
    }

    if (this.highScoreNameCursor < NAME_LENGTH) {
      entry.name = withCharacter(entry.name, this.highScoreNameCursor, key);
      this.highScoreNameCursor++;
    }

    return 'edited';
  }

  /** Mark the end of a short name ('?' when empty), remove the cursor and highlight the row. */
  private finishName(entry: HighScoreEntry, services: HighScoreServices): void {
    const count = this.highScoreNameCursor;

    if (count < NAME_LENGTH) {
      entry.name = withCharacter(entry.name, count, count === 0 ? '?' : ' ');
    }

    this.nameCursor = undefined;
    this.drawHighScoreTable(services.invalidate);
    const highlight = this.highlightCell;

    for (let tile = HIGHLIGHT_LAST_TILE; tile >= 0; tile--) {
      this.game.renderer.overlayTiles[highlight + tile] = HIGHLIGHT_INK;
    }
  }

  /** The whole high-score screen: ranks the finished game's score, takes a name for it if it ranks, and shows the table. */
  async runHighScoreScreen(services: HighScoreServices): Promise<{
    returnToMenu: boolean;
    inserted: boolean;
  }> {
    this.game.scenes.loadSceneResourceAndResetViewport(SCENE_BACKGROUND_COLOR, services.invalidate);
    const playerScore = this.game.session.active.score;

    this.highlightCell =
      (highScoreTable.firstRow + highScoreTable.ranks) * TileGrid.Columns +
      highScoreTable.rankColumn;
    this.drawHighScoreTable(services.invalidate);
    const rank = this.moveUpPastLowerScores(playerScore);
    const inserted = rank !== highScoreTable.ranks;

    if (inserted) {
      this.entries[rank] = { score: playerScore, name: BLANK_NAME };
      this.drawHighScoreTable(services.invalidate);

      while (services.readFire()) {
        await services.yieldInput();
      }

      await this.collectHighScoreName(rank, services);
    }

    const returnToMenu = await this.showTable(inserted, services);

    return { returnToMenu, inserted };
  }

  /**
   * The new score starts in the spare entry below the table and moves up past lower scores, taking
   * the highlight with it. Returns its rank.
   */
  private moveUpPastLowerScores(playerScore: Score): number {
    let rank: number = highScoreTable.ranks;

    while (rank !== 0) {
      const previousEntry = requiredAt(this.entries, rank - 1);

      if (compareScores(playerScore, previousEntry.score) <= 0) {
        break;
      }

      this.entries[rank] = { score: previousEntry.score, name: previousEntry.name };
      rank--;
      this.highlightCell -= TileGrid.Columns;
    }

    return rank;
  }

  /** Leave the table up until a key, fire or the end of the wait; true when the demo should exit. */
  private async showTable(inserted: boolean, services: HighScoreServices): Promise<boolean> {
    if (inserted && this.game.input.controls.attack) {
      return false;
    }

    const waits = inserted
      ? GameParameters.highScores.rankedScoreWaits
      : GameParameters.highScores.unrankedScoreWaits;

    for (let remaining = waits; remaining > 0; remaining--) {
      if (
        (await services.waitWithSceneUpdates(GameParameters.highScores.waitUpdates)) ||
        (await services.checkAttractExit())
      ) {
        return true;
      }

      if (this.game.session.mode.kind !== 'attract' && services.readFire()) {
        return false;
      }
    }

    return false;
  }
}
