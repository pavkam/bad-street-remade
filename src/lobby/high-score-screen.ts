import { NAME_LENGTH } from './high-score-table.js';
import { TextField } from './text-field.js';
import { type ScreenLine, TEXT_HEIGHT } from './text-screen.js';
import { requiredAt } from '../utils.js';
import type { FlowStep } from '../game/index.js';
import type { Game } from '../game/game.js';

/** Name entry ends on its own after this many polls without a key. */
export const NAME_ENTRY_IDLE_POLLS = 7968;
/** The table stays up this many frames after a score that made it into the table. */
const RANKED_SCORE_FRAMES = 89;
/** ...and after one that did not. */
const UNRANKED_SCORE_FRAMES = 70;

/** What a name that was left empty shows. */
const EMPTY_NAME = '?';

/** A name being typed into the table's row `rank`. */
interface NameEntry {
  readonly rank: number;
  readonly field: TextField;
}

/** Where the table stands, in percents of the screen: ranks and points end at their place, names begin at theirs. */
export const highScoreTable = { top: 40, ranksEnd: 32.5, names: 40, pointsEnd: 70 } as const;

/** The title, and the heads of the columns over the first row. */
export const highScoreHeadings: readonly ScreenLine[] = [
  { x: 50, top: 28, text: 'THE TOP TEN', align: 'centre' },
  { x: highScoreTable.names, top: highScoreTable.top - TEXT_HEIGHT, text: 'NAME   SCORE' },
];

/** A row of the table. */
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
    const top = highScoreTable.top + rank * TEXT_HEIGHT;

    return [
      { x: highScoreTable.ranksEnd, top, text: String(rank + 1), align: 'right' },
      { x: highScoreTable.names, top, text: rank === typing?.rank ? typing.text : name },
      { x: highScoreTable.pointsEnd, top, text: String(score), align: 'right' },
    ];
  });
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
    screenText.show(highScoreHeadings);
    screenText.show(
      highScoreRows(
        highScores.rows,
        typing && { rank: typing.rank, text: typing.field.shown(cursor === 'underscore') },
      ),
    );
  }

  private async blinkCursor(): Promise<void> {
    await this.game.renderFrame();
    this.cursorBlinkedOn = !this.cursorBlinkedOn;

    this.drawTable(this.cursorBlinkedOn ? 'underscore' : 'blank');
  }

  /** Blink once, then again while a key is held: a key is waited out before polling for the next. */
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
    while (!this.game.isStopped() && !typing.field.waitedOut()) {
      if (this.game.readFire()) {
        endedByFire = true;
        break;
      }

      await this.blinkCursor();

      if (this.game.isStopped()) {
        break;
      }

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

      // The cursor is redrawn after an edit only; a key that changed nothing is just waited out.
      if (pressed === 'edited') {
        this.drawTable();
      }

      await this.blinkUntilKeysReleased();
    }

    this.nameEntry = undefined;

    if (this.game.isStopped()) {
      return false;
    }

    typing.field.finish(EMPTY_NAME);
    row.name = typing.field.text;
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

        if (this.game.isStopped()) {
          return 'to-menu';
        }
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
