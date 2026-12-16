import { GameParameters } from '../parameters.js';
import { SCENE_BACKGROUND_COLOR } from '../rendering/scene/setup.js';
import { fontTiles, GlyphTile } from '../ui/font.js';
import { NAME_LENGTH, NameEntry } from './name-entry.js';
import { TileGrid } from '../rendering/video-format.js';
import { highScoreTable, screenText, type ScreenTextContext } from '../ui/screen-text.js';
import { requiredAt } from '../encoding.js';
import type { FlowStep, PlayerSession } from './players.js';
import type { GameInput } from '../input/controls.js';
import { compareScores, type Score, scoreFromPoints } from './score-value.js';
import {
  drawScore,
  drawScreenText,
  type TileContext,
  writePrimaryTile,
} from '../rendering/tiles.js';

const BLANK_NAME = ' '.repeat(NAME_LENGTH);
/** The finished name's row is highlighted across this many tiles after its first one, in ink 7. */
const HIGHLIGHT_LAST_TILE = 20;
const HIGHLIGHT_INK = 7;

export interface HighScoreServices {
  renderFrame(): Promise<void>;
  /** Loads the plain scene the table is drawn on: the colour, and the tiles to redraw. */
  loadScene(color: number): void;
  waitWithSceneUpdates(delay: number): Promise<boolean>;
  checkAttractExit(): Promise<FlowStep>;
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

/** What the high-score table needs of the game: the players, input and the overlay tiles. */
export type HighScoresContext = TileContext &
  ScreenTextContext & {
    readonly session: Pick<PlayerSession, 'mode' | 'active'>;
    readonly input: Pick<GameInput, 'controls'>;
  };

/** The high-score table: ranking a new score, entering its name and drawing the table. */
export class HighScores {
  /** The name being typed; undefined unless one is being entered. */
  nameEntry: NameEntry | undefined;
  entries: HighScoreEntry[] = startingHighScores();

  /** The best score, which the HUD shows beside the players' scores. */
  get leader(): HighScoreEntry {
    return requiredAt(this.entries, 0);
  }

  /** Whether the next blink shows the underscore; the phase carries over between cells. */
  cursorBlinkedOn = false;
  constructor(private readonly game: HighScoresContext) {}
  drawHighScoreTable(): void {
    drawScreenText(this.game, screenText.highScoreTitle);
    drawScreenText(this.game, screenText.highScoreColumns);

    for (const [rank, entry] of this.entries.slice(0, highScoreTable.ranks).entries()) {
      const rowStart = (highScoreTable.firstRow + rank) * TileGrid.Columns;

      const rankNumber = scoreFromPoints(rank + 1);

      drawScore(this.game, rowStart + highScoreTable.rankColumn, rankNumber);

      const nameTiles = fontTiles(entry.name);
      const typing = this.nameEntry;

      if (typing?.rank === rank && typing.letters < NAME_LENGTH) {
        nameTiles[typing.letters] =
          typing.shown === 'underscore' ? GlyphTile.underscore : GlyphTile.blank;
      }

      for (const [character, tile] of nameTiles.entries()) {
        writePrimaryTile(this.game, rowStart + highScoreTable.nameColumn + character, tile);
      }

      drawScore(this.game, rowStart + highScoreTable.pointsColumn, entry.score);
    }
  }

  async blinkHighScoreNameEntry(services: HighScoreServices): Promise<void> {
    await services.renderFrame();
    this.cursorBlinkedOn = !this.cursorBlinkedOn;

    if (this.nameEntry) {
      this.nameEntry.shown = this.cursorBlinkedOn ? 'underscore' : 'blank';
    }

    this.drawHighScoreTable();
  }

  /** Blink once, then again while a key is held: the original waits a key out before polling for the next. */
  private async blinkUntilKeysReleased(services: HighScoreServices): Promise<void> {
    do {
      await this.blinkHighScoreNameEntry(services);
    } while (services.pollKey() !== undefined);
  }

  /** Takes the name for the row at `rank` from the keys, until Enter, fire or the idle limit; the finished entry. */
  async collectHighScoreName(rank: number, services: HighScoreServices): Promise<NameEntry> {
    // The rank comes from `insertHighScore` (below the table's rows), so the row exists.
    const typing = new NameEntry(rank, requiredAt(this.entries, rank));
    let finished = false;

    this.nameEntry = typing;

    while (!finished) {
      this.drawCursor(typing);
      await this.blinkUntilKeysReleased(services);

      for (;;) {
        typing.idlePolls++;

        // The name is taken as typed once the player has been idle this long; any key restarts the wait.
        if (typing.idlePolls === GameParameters.highScores.nameEntryIdlePolls) {
          finished = true;
          break;
        }

        if (services.readFire()) {
          finished = true;
          break;
        }

        await this.blinkHighScoreNameEntry(services);
        const key = services.readNameKey();

        if (key === undefined) {
          continue;
        }

        typing.idlePolls = 0;
        const result = typing.press(key);

        if (result === 'ignored') {
          // A key that changes nothing still restarts the wait, and is waited out like any other.
          await this.blinkUntilKeysReleased(services);
          continue;
        }

        finished = result === 'finished';
        break;
      }
    }

    this.finishName(typing);

    return typing;
  }

  /** The table with the cursor's cell blank, as after an edit. */
  private drawCursor(typing: NameEntry): void {
    typing.shown = 'blank';
    this.drawHighScoreTable();
  }

  /** Mark the end of a short name, remove the cursor and highlight the row. */
  private finishName(typing: NameEntry): void {
    typing.finish();
    this.nameEntry = undefined;
    this.drawHighScoreTable();
    const highlight = this.highlightCellOf(typing.rank);

    for (let tile = HIGHLIGHT_LAST_TILE; tile >= 0; tile--) {
      this.game.renderer.overlayTiles[highlight + tile] = HIGHLIGHT_INK;
    }
  }

  /** The first tile of the table row at `rank`: the rank number, which the highlight starts from. */
  private highlightCellOf(rank: number): number {
    return (highScoreTable.firstRow + rank) * TileGrid.Columns + highScoreTable.rankColumn;
  }

  /** The whole high-score screen: ranks the finished game's score, takes a name for it if it ranks, and shows the table. */
  async runHighScoreScreen(services: HighScoreServices): Promise<{
    returnToMenu: boolean;
    inserted: boolean;
  }> {
    services.loadScene(SCENE_BACKGROUND_COLOR);
    const playerScore = this.game.session.active.score;

    this.drawHighScoreTable();
    const rank = this.moveUpPastLowerScores(playerScore);
    const inserted = rank !== highScoreTable.ranks;

    if (inserted) {
      this.entries[rank] = { score: playerScore, name: BLANK_NAME };
      this.drawHighScoreTable();

      while (services.readFire()) {
        await services.yieldInput();
      }

      await this.collectHighScoreName(rank, services);
    }

    const returnToMenu = await this.showTable(inserted, services);

    return { returnToMenu, inserted };
  }

  /**
   * The new score starts in the spare entry below the table and moves up past lower scores. Returns
   * its rank.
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
        (await services.checkAttractExit()) === 'to-menu'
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
