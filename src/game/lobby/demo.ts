import { type ButtonName, ButtonSet } from '../input.js';
import { requiredAt } from '../required.js';
import type { BadstrGame, FlowStep } from '../controller.js';
import type { GameComponents, RandomInteger } from '../components.js';
import { GameParameters } from '../parameters.js';

/** What the demo player does: the buttons it holds for a number of player-action polls. */
interface AttractGesture {
  readonly buttons: ButtonSet;
  readonly polls: number;
}

interface WeightedGesture extends AttractGesture {
  /** How many of the equally likely draws pick this gesture. */
  readonly weight: number;
}

/**
 * Holds the buttons for `polls` player-action polls; movement and animation can take several game
 * updates between those polls. `weight` is how many of the equally likely draws pick it.
 */
const hold = (
  buttons: ButtonSet,
  { polls, weight = 1 }: { polls: number; weight?: number },
): WeightedGesture => ({
  buttons,
  polls,
  weight,
});
/** Presses the buttons for a single poll. */
const tap = (buttons: ButtonSet, { weight = 1 }: { weight?: number } = {}): WeightedGesture =>
  hold(buttons, { polls: 1, weight });

const buttons = (...held: ButtonName[]): ButtonSet => ButtonSet.of(...held);
const gestureValues = GameParameters.attractDemo.gestures;
const walkRight = hold(buttons('right'), gestureValues.walkRight);
const walkLeft = hold(buttons('left'), gestureValues.walkLeft);
const jump = tap(buttons('up'), gestureValues.jump);
const jumpForward = tap(buttons('up', 'right'), gestureValues.jumpForward);
const duck = hold(buttons('down'), gestureValues.duck);
const upAttack = tap(buttons('up', 'attack'), gestureValues.upAttack);
const forwardAttack = tap(buttons('right', 'attack'), gestureValues.forwardAttack);
const backAttack = tap(buttons('left', 'attack'), gestureValues.backAttack);

/**
 * The gestures in a fixed order. One draw of `DRAWS.length` values picks the gesture: a gesture
 * owns as many consecutive draws as its weight, in this order. The order matters, and the
 * enemies share the random source, so a reorder changes the demo's moves.
 */
const GESTURES = [
  walkRight,
  walkLeft,
  jump,
  jumpForward,
  duck,
  upAttack,
  forwardAttack,
  backAttack,
];

// Preserve the draw order as well as the odds, since the enemies share this random source.
const DRAWS: readonly AttractGesture[] = GESTURES.flatMap((gesture) =>
  Array.from({ length: gesture.weight }, () => gesture),
);

/** The demo player's next gesture, drawn with `randomInteger`. */
export function drawAttractGesture(randomInteger: (count: number) => number): AttractGesture {
  return requiredAt(DRAWS, randomInteger(DRAWS.length));
}

/** The demo's player: a scripted one that holds the buttons of one gesture after another. */
export class DemoPlayer {
  /** Polls left of the current gesture; at zero the next gesture is drawn first, then counted. */
  private pollsLeft = 0;
  private held = ButtonSet.none;

  constructor(private readonly randomInteger: RandomInteger) {}

  /** The buttons held at this poll. */
  readButtons(): ButtonSet {
    if (this.pollsLeft === 0) {
      const gesture = drawAttractGesture(this.randomInteger);

      this.held = gesture.buttons;
      this.pollsLeft = gesture.polls;
    }

    this.pollsLeft--;

    return this.held;
  }
}

/** What the attract demo needs of the game: its waits and key polling, and the session and high-score tables. */
type AttractDemoContext = Pick<
  BadstrGame,
  'readFire' | 'waitWithSceneUpdates' | 'pollKey' | 'highScores'
> & {
  readonly components: Pick<GameComponents, 'session' | 'highScores'>;
};

/** The attract demo: any key or fire leaves it, and its end shows the high-score table. */
export class AttractDemo {
  /**
   * How long the demo, or the table it ends on, still runs: in polls, one per `checkExit`, so a frame
   * of the demo and a wait of the table count alike. See `timeIsUp`.
   */
  private pollsLeft = 0;

  constructor(private readonly game: AttractDemoContext) {}

  /** The demo starts: it runs for its own length. */
  begin(): void {
    this.pollsLeft = GameParameters.attractDemo.durationPolls;
  }

  /**
   * One poll of the demo (or of its table): 'to-menu' once a key or fire has left it or its polls ran
   * out and the table was shown. Outside the demo it does nothing.
   */
  async checkExit(): Promise<FlowStep> {
    const state = this.game.components;

    if (!state.session.isDemo) {
      return 'continue';
    }

    if (this.game.pollKey() !== undefined) {
      return 'to-menu';
    }

    if (this.timeIsUp()) {
      await this.finish();

      return 'to-menu';
    }

    return this.game.readFire() ? 'to-menu' : 'continue';
  }

  /**
   * Counts one poll; true when the time is up. The demo has `durationPolls`. A table after the demo's
   * player died goes on with what the demo had left; a table after the time was up has
   * `repeatDurationPolls` of its own.
   */
  private timeIsUp(): boolean {
    if (this.pollsLeft === 0) {
      this.pollsLeft = GameParameters.attractDemo.repeatDurationPolls;

      return false;
    }

    this.pollsLeft--;

    return this.pollsLeft === 0;
  }

  /** End the demo: show the high-score table and wait for a key. */
  async finish(): Promise<void> {
    const state = this.game.components;

    // The demo's points are nobody's: its table ranks nothing.
    if (
      (await state.highScores.runHighScoreScreen(this.game.highScores, undefined)).step ===
      'to-menu'
    ) {
      return;
    }

    for (let remaining = GameParameters.attractDemo.exitWaits; remaining > 0; remaining--) {
      if (
        (await this.game.waitWithSceneUpdates(GameParameters.highScores.waitUpdates)) ===
          'to-menu' ||
        this.game.readFire()
      ) {
        return;
      }
    }
  }
}
