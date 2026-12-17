import { Screen } from '../rendering/screen.js';
import { TextField } from './text-field.js';
import { line, type ScreenLine, textWidth } from '../rendering/font.js';
import { SCREEN_COLOURS } from '../rendering/drawing.js';
import { Player } from '../session/player.js';
import { requiredAt } from '../utils.js';
import type { FlowStep } from '../game/index.js';
import type { Game } from '../game/game.js';

/** Name entry ends on its own after this many polls without a key. */
export const NAME_ENTRY_IDLE_POLLS = 7968;
/** The table stays up this many frames after a score that made it into the table. */
const RANKED_SCORE_FRAMES = 89;
/** ...and after one that did not. */
const UNRANKED_SCORE_FRAMES = 70;

/** Characters in a high-score name. */
const NAME_LENGTH = 3;

/** What a name that was left empty shows. */
const EMPTY_NAME = '?';

/** A name being typed into the table's row `rank`. */
interface NameEntry {
  readonly rank: number;
  readonly field: TextField;
}

/** The ten ranked rows start at row 10; rank, name and points each have a column. */
export const highScoreTable = {
  firstRow: 10,
  ranks: 10,
  rankColumn: 7,
  nameColumn: 16,
  pointsColumn: 22,
} as const;

/** The high-score title sits this many rows above the table. */
const TITLE_ROWS_ABOVE_TABLE = 3;

/**
 * The title sits three rows above the table, centred (rounding a half cell left); the column heads
 * start at the name column on the row above the table.
 */
export const highScoreHeadings = [
  line(
    Math.floor((Screen.TEXT_GRID.columns - textWidth('THE TOP TEN')) / 2),
    highScoreTable.firstRow - TITLE_ROWS_ABOVE_TABLE,
    'THE TOP TEN',
  ),
  line(highScoreTable.nameColumn, highScoreTable.firstRow - 1, 'NAME   SCORE'),
];

/** A row of the table: a rank and a score are right-aligned in the places of a score. */
interface TableRow {
  readonly name: string;
  readonly score: number;
}

/**
 * The ten ranked rows. The name being typed shows as the field shows it, with its cursor cell an
 * underscore or a blank.
 */
function highScoreRows(
  rows: readonly TableRow[],
  typing?: { rank: number; text: string },
): ScreenLine[] {
  return rows.flatMap(({ name, score }, rank) => {
    const row = highScoreTable.firstRow + rank;

    return [
      line(highScoreTable.rankColumn, row, String(rank + 1).padStart(Player.scorePlaces)),
      line(highScoreTable.nameColumn, row, rank === typing?.rank ? typing.text : name),
      line(highScoreTable.pointsColumn, row, String(score).padStart(Player.scorePlaces)),
    ];
  });
}

/** One row of the table: a score and the initials of the player who earned it (spaces are blank). */
interface HighScoreEntry {
  score: number;
  name: string;
}

/** The name of a row nobody has typed into yet. */
const BLANK_NAME = ' '.repeat(NAME_LENGTH);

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

/** The ranked rows of the table, best first: a new score takes its place and the last row falls off. */
export class HighScoreTable {
  readonly rows: HighScoreEntry[] = Object.entries(STARTING_SCORES).map(([name, points]) => ({
    score: points,
    name,
  }));

  /** The best score, which the HUD shows beside the players' scores (the first row: rows are kept best first). */
  get leader(): HighScoreEntry {
    return requiredAt(this.rows, 0);
  }

  /**
   * Puts a score in at its rank, below every score at least as high, with a blank name to type into;
   * the rows below it move down and the last falls off. Gives the rank, or undefined when the score
   * is too low to rank.
   */
  insert(score: number): number | undefined {
    const rank = this.rows.findIndex((row) => score > row.score);

    if (rank < 0) {
      return undefined;
    }

    this.rows.splice(rank, 0, { score, name: BLANK_NAME });
    this.rows.pop();

    return rank;
  }
}

/** The high-score screen: ranking a new score, entering its name and showing the table. */
export class HighScoreScreen {
  /** The name being typed; undefined unless one is being entered. */
  nameEntry: NameEntry | undefined;
  /** Whether the next blink shows the underscore; the phase carries over between cells. */
  private cursorBlinkedOn = false;

  constructor(private readonly game: Game) {}

  /**
   * Draws the table; the name being typed shows `cursor` in its next cell (the blink alternates it,
   * an edit blanks it).
   */
  private drawTable(cursor: 'underscore' | 'blank' = 'blank'): void {
    const { screenText, highScores } = this.game;
    const typing = this.nameEntry;

    screenText.clear();
    screenText.show(highScoreHeadings, SCREEN_COLOURS.text);
    screenText.show(
      highScoreRows(
        highScores.rows,
        typing && { rank: typing.rank, text: typing.field.shown(cursor === 'underscore') },
      ),
      SCREEN_COLOURS.text,
    );
  }

  private async blinkCursor(): Promise<void> {
    await this.game.renderFrame();
    this.cursorBlinkedOn = !this.cursorBlinkedOn;

    this.drawTable(this.cursorBlinkedOn ? 'underscore' : 'blank');
  }

  /** Blink once, then again while a key is held: the original waits a key out before polling for the next. */
  private async blinkUntilKeysReleased(): Promise<void> {
    do {
      await this.blinkCursor();
    } while (this.game.pollKey() !== undefined);
  }

  /** Takes the name for the row at `rank` from the keys, until Enter, fire or the idle limit; whether fire ended it. */
  private async takeName(rank: number): Promise<boolean> {
    // The rank comes from `HighScoreTable.insert`, so the row exists.
    const row = requiredAt(this.game.highScores.rows, rank);
    const typing: NameEntry = { rank, field: new TextField(NAME_LENGTH, NAME_ENTRY_IDLE_POLLS) };
    let endedByFire = false;

    this.nameEntry = typing;
    this.drawTable();
    await this.blinkUntilKeysReleased();

    // The name is taken as typed once the player has been idle this long; any key restarts the wait.
    while (!typing.field.waitedOut()) {
      if (this.game.readFire()) {
        endedByFire = true;
        break;
      }

      await this.blinkCursor();
      this.game.boundary('high-score.key');
      const key = this.game.pollKey();

      if (key === undefined) {
        continue;
      }

      typing.field.keyCame();
      const pressed = typing.field.press(key);

      row.name = typing.field.text;

      if (pressed === 'finished') {
        break;
      }

      // The original redraws the cursor after an edit only; a key that changed nothing is just waited out.
      if (pressed === 'edited') {
        this.drawTable();
      }

      await this.blinkUntilKeysReleased();
    }

    typing.field.finish(EMPTY_NAME);
    row.name = typing.field.text;
    this.nameEntry = undefined;
    this.drawTable();

    return endedByFire;
  }

  /**
   * The whole high-score screen: ranks `score`, takes a name for it if it ranks, and shows the table.
   * With no score (the demo's end) the table is only shown.
   */
  async run(score: number | undefined): Promise<FlowStep> {
    const environment = this.game.host;

    this.game.beginScreen();
    this.drawTable();
    const rank = score === undefined ? undefined : this.game.highScores.insert(score);
    const inserted = rank !== undefined;

    if (inserted) {
      this.drawTable();

      while (this.game.readFire()) {
        await environment.yieldInput();
      }

      // RULE: fire that ends the name leaves the table too. Enter ends the name as a typed key, before the
      // game looks at it as fire, so the table stays up for at least a frame.
      if (await this.takeName(rank)) {
        return 'continue';
      }
    }

    return this.showTable(inserted);
  }

  /** Leave the table up until a key, fire or the end of the wait; 'to-menu' when a key or the demo's end leaves it. */
  private async showTable(inserted: boolean): Promise<FlowStep> {
    const frames = inserted ? RANKED_SCORE_FRAMES : UNRANKED_SCORE_FRAMES;

    for (let remaining = frames; remaining > 0; remaining--) {
      if (
        (await this.game.waitFrames(1)) === 'to-menu' ||
        (await this.game.demo.checkExit()) === 'to-menu'
      ) {
        return 'to-menu';
      }

      if (!this.game.session.isDemo && this.game.readFire()) {
        return 'continue';
      }
    }

    return 'continue';
  }
}
