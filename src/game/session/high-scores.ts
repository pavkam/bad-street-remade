import { fontTiles, GlyphTile, isTypedNameCharacter } from '../../data/font.js';
import { initialHighScoreTable } from '../../data/high-score-table.js';
import { TileGrid } from '../rendering/video-format.js';
import { highScoreTable, screenText } from '../../data/screen-text.js';
import { requiredAt, WORD_MASK } from '../encoding.js';
import type { GameComponents } from '../components.js';
import { compareScores, type Score, scoreFromPoints } from './score-value.js';
import {
  drawBcdScore,
  drawScreenText,
  type InvalidateTiles,
  writePrimaryTile,
} from '../rendering/tiles.js';

/** Characters in a high-score name. */
const NAME_LENGTH = 3;
const BLANK_NAME = ' '.repeat(NAME_LENGTH);
/**
 * The name-entry timer counts up through a 16-bit word from this value and ends the entry when it
 * wraps to zero: 7,968 polls without a key. Any key restarts it.
 */
const NAME_ENTRY_TIMEOUT_START = 57568;
/** The finished name's row is highlighted across this many tiles after its first one, in ink 7. */
const HIGHLIGHT_LAST_TILE = 20;
const HIGHLIGHT_INK = 7;
const UNRANKED_SCORE_WAITS = 70;
// The original decrements 90 immediately after name entry, before the first wait.
const RANKED_SCORE_WAITS = 89;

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

/** HighScores owns this subsystem's values and operations. */
export class HighScores {
  highScoreNameCursor = 0;
  /** The name cell being typed into; undefined unless a name is being entered. */
  nameCursor: NameCursor | undefined;

  highScoreEntryTimeout = 0;
  entries: HighScoreEntry[] = initialHighScoreTable();

  /** Whether the next blink shows the underscore; the phase carries over between cells. */
  cursorBlinkedOn = false;
  highlightCell = 0;
  constructor(readonly game: GameComponents) {}
  drawHighScoreTable(invalidate: InvalidateTiles): void {
    drawScreenText(this.game, screenText.highScoreTitle, invalidate);
    drawScreenText(this.game, screenText.highScoreColumns, invalidate);

    for (let rank = 0; rank < highScoreTable.ranks; rank++) {
      const rowStart = (highScoreTable.firstRow + rank) * TileGrid.Columns;
      const entry = requiredAt(this.entries, rank);

      const rankNumber = scoreFromPoints(rank + 1);

      drawBcdScore(this.game, rowStart + highScoreTable.rankColumn, rankNumber, invalidate);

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

      drawBcdScore(this.game, rowStart + highScoreTable.pointsColumn, entry.score, invalidate);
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
    const entry = requiredAt(this.entries, rank);
    let position = 0;

    this.highScoreNameCursor = 0;
    this.highScoreEntryTimeout = NAME_ENTRY_TIMEOUT_START;
    let finished = false;

    while (!finished) {
      this.nameCursor = { rank, position, shown: 'blank' };
      this.drawHighScoreTable(services.invalidate);
      do {
        await this.blinkHighScoreNameEntry(services);
      } while (services.pollKey() !== undefined);

      for (;;) {
        this.highScoreEntryTimeout = (this.highScoreEntryTimeout + 1) & WORD_MASK;

        if (this.highScoreEntryTimeout === 0) {
          this.game.input.cachedKey = 'timeout';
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

        this.highScoreEntryTimeout = NAME_ENTRY_TIMEOUT_START;

        if (key === '\b') {
          const count = this.highScoreNameCursor;

          if (count === 0) {
            continue;
          }

          this.highScoreNameCursor--;

          position--;
          entry.name = withCharacter(entry.name, position, ' ');
          break;
        }

        if (key === '\r' || key === '1') {
          finished = true;
          break;
        }

        if (key.length !== 1) {
          continue;
        }

        // Anything but '0' to 'Z' is ignored; lowercase is not folded to capitals.
        if (!isTypedNameCharacter(key)) {
          continue;
        }

        if (this.highScoreNameCursor >= NAME_LENGTH) {
          break;
        }

        entry.name = withCharacter(entry.name, position, key);
        position++;
        this.highScoreNameCursor++;
        break;
      }
    }

    const count = this.highScoreNameCursor;

    if (count < NAME_LENGTH) {
      entry.name = withCharacter(entry.name, position, count === 0 ? '?' : ' ');
    }

    this.nameCursor = undefined;
    this.drawHighScoreTable(services.invalidate);
    const highlight = this.highlightCell;

    for (let tile = HIGHLIGHT_LAST_TILE; tile >= 0; tile--) {
      this.game.renderer.overlayTiles[highlight + tile] = HIGHLIGHT_INK;
    }
  }

  async insertHighScoreAndRequestName(services: HighScoreServices): Promise<{
    returnToMenu: boolean;
    inserted: boolean;
  }> {
    this.game.scenes.loadSceneResourceAndResetViewport(6, services.invalidate);
    const playerScore = this.game.session.active.score;

    let highlight =
      (highScoreTable.firstRow + highScoreTable.ranks) * TileGrid.Columns +
      highScoreTable.rankColumn;

    this.highlightCell = highlight & WORD_MASK;
    this.drawHighScoreTable(services.invalidate);
    // The new score starts in the spare entry below the table and moves up past lower scores.
    let rank: number = highScoreTable.ranks;

    while (rank !== 0) {
      const previousEntry = requiredAt(this.entries, rank - 1);

      if (compareScores(playerScore, previousEntry.score) <= 0) {
        break;
      }

      this.entries[rank] = { score: previousEntry.score, name: previousEntry.name };
      rank--;
      highlight = (highlight - TileGrid.Columns) & WORD_MASK;
      this.highlightCell = highlight;
    }

    const inserted = rank !== highScoreTable.ranks;

    if (inserted) {
      this.entries[rank] = { score: playerScore, name: BLANK_NAME };
      this.drawHighScoreTable(services.invalidate);

      while (services.readFire()) {
        await services.yieldInput();
      }

      await this.collectHighScoreName(rank, services);
    }

    let returnToMenu = false;
    const alreadyPressed = inserted && this.game.input.isFireHeld();

    if (!alreadyPressed) {
      const waits = inserted ? RANKED_SCORE_WAITS : UNRANKED_SCORE_WAITS;

      for (let remaining = waits; remaining > 0; remaining--) {
        if ((await services.waitWithSceneUpdates(3)) || (await services.checkAttractExit())) {
          returnToMenu = true;
          break;
        }

        if (this.game.session.mode.kind !== 'attract' && services.readFire()) {
          break;
        }
      }
    }

    return { returnToMenu, inserted };
  }
}
