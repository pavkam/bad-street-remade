import { GameParameters } from '../parameters.js';
import { SCENE_BACKGROUND_COLOR } from '../rendering/scene/setup.js';
import { Ink } from '../rendering/palette.js';
import { NAME_LENGTH, NameEntry } from './name-entry.js';
import type { Score } from './score-value.js';
import { highScoreRows, screenText, type ScreenTextContext } from '../ui/screen-text.js';
import { requiredAt } from '../encoding.js';
import type { FlowStep, PlayerSession } from './players.js';
import type { GameInput } from '../input/controls.js';
import type { TileContext } from '../rendering/scene/repaint-box.js';
import type { SceneRenderer } from '../rendering/scene/renderer.js';

/** One row of the table: a score and the initials of the player who earned it (spaces are blank). */
interface HighScoreEntry {
  score: Score;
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
  insert(score: Score): number | undefined {
    const rank = this.rows.findIndex((row) => score > row.score);

    if (rank < 0) {
      return undefined;
    }

    this.rows.splice(rank, 0, { score, name: BLANK_NAME });
    this.rows.pop();

    return rank;
  }
}

export interface HighScoreServices {
  renderFrame(): Promise<void>;
  /** Loads the plain scene the table is drawn on: the colour. */
  loadScene(color: number): void;
  waitWithSceneUpdates(delay: number): Promise<boolean>;
  checkAttractExit(): Promise<FlowStep>;
  pollKey(): string | undefined;
  readNameKey(): string | undefined;
  readFire(): boolean;
  yieldInput(): Promise<void>;
}
/** What the high-score table needs of the game: the players, input and the text it shows. */
type HighScoresContext = TileContext &
  ScreenTextContext & {
    readonly session: Pick<PlayerSession, 'isDemo' | 'active'>;
    readonly input: Pick<GameInput, 'controls'>;
    readonly renderer: Pick<SceneRenderer, 'backdrop'>;
  };

/** The high-score table: ranking a new score, entering its name and drawing the table. */
export class HighScores {
  /** The name being typed; undefined unless one is being entered. */
  nameEntry: NameEntry | undefined;
  readonly table = new HighScoreTable();

  /** The best score, which the HUD shows beside the players' scores. */
  get leader(): HighScoreEntry {
    return this.table.leader;
  }

  /** Whether the next blink shows the underscore; the phase carries over between cells. */
  private cursorBlinkedOn = false;
  constructor(private readonly game: HighScoresContext) {}
  /**
   * Draws the table; the name being typed shows `cursor` in its next cell (the blink alternates it,
   * an edit blanks it).
   */
  private drawHighScoreTable(cursor: 'underscore' | 'blank' = 'blank'): void {
    const { backdrop } = this.game.renderer;
    const typing = this.nameEntry;

    backdrop.clear();
    backdrop.show(screenText.highScoreTitle, Ink.yellow);
    backdrop.show(screenText.highScoreColumns, Ink.yellow);
    backdrop.show(
      highScoreRows(
        this.table.rows,
        typing && {
          rank: typing.rank,
          letters: typing.letters,
          underscore: cursor === 'underscore',
        },
      ),
      Ink.yellow,
    );
  }

  private async blinkHighScoreNameEntry(services: HighScoreServices): Promise<void> {
    await services.renderFrame();
    this.cursorBlinkedOn = !this.cursorBlinkedOn;

    this.drawHighScoreTable(this.cursorBlinkedOn ? 'underscore' : 'blank');
  }

  /** Blink once, then again while a key is held: the original waits a key out before polling for the next. */
  private async blinkUntilKeysReleased(services: HighScoreServices): Promise<void> {
    do {
      await this.blinkHighScoreNameEntry(services);
    } while (services.pollKey() !== undefined);
  }

  /** Takes the name for the row at `rank` from the keys, until Enter, fire or the idle limit; the finished entry. */
  async collectHighScoreName(rank: number, services: HighScoreServices): Promise<NameEntry> {
    // The rank comes from `HighScoreTable.insert`, so the row exists.
    const typing = new NameEntry(rank, requiredAt(this.table.rows, rank));

    this.nameEntry = typing;
    this.drawHighScoreTable();
    await this.blinkUntilKeysReleased(services);

    // The name is taken as typed once the player has been idle this long; any key restarts the wait.
    while (++typing.idlePolls !== GameParameters.highScores.nameEntryIdlePolls) {
      if (services.readFire()) {
        break;
      }

      await this.blinkHighScoreNameEntry(services);
      const key = services.readNameKey();

      if (key === undefined) {
        continue;
      }

      typing.idlePolls = 0;
      const pressed = typing.press(key);

      if (pressed === 'finished') {
        break;
      }

      // The original redraws the cursor after an edit only; a key that changed nothing is just waited out.
      if (pressed === 'edited') {
        this.drawHighScoreTable();
      }

      await this.blinkUntilKeysReleased(services);
    }

    this.finishName(typing);

    return typing;
  }

  /**
   * Mark the end of a short name and remove the cursor. (The original also set the finished row's ink
   * to the text ink; every table cell already has it, so there is nothing to show.)
   */
  private finishName(typing: NameEntry): void {
    typing.finish();
    this.nameEntry = undefined;
    this.drawHighScoreTable();
  }

  /** The whole high-score screen: ranks the finished game's score, takes a name for it if it ranks, and shows the table. */
  async runHighScoreScreen(services: HighScoreServices): Promise<{
    returnToMenu: boolean;
    inserted: boolean;
  }> {
    services.loadScene(SCENE_BACKGROUND_COLOR);
    const playerScore = this.game.session.active.score;

    this.drawHighScoreTable();
    const rank = this.table.insert(playerScore);
    const inserted = rank !== undefined;

    if (inserted) {
      this.drawHighScoreTable();

      while (services.readFire()) {
        await services.yieldInput();
      }

      await this.collectHighScoreName(rank, services);
    }

    const returnToMenu = await this.showTable(inserted, services);

    return { returnToMenu, inserted };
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

      if (!this.game.session.isDemo && services.readFire()) {
        return false;
      }
    }

    return false;
  }
}
