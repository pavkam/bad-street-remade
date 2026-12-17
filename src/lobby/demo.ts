import { type ButtonName, ButtonSet } from '../actors/controls.js';
import { requiredAt } from '../utils.js';
import type { BadstrGame, FlowStep } from '../game.js';
import type { RandomInteger } from '../utils.js';

/**
 * The demo ends after this many polls (the same number as the menu's `IDLE_FRAMES_BEFORE_DEMO`: the
 * original went on counting where the menu's count stopped).
 */
const DURATION_POLLS = 160;
/**
 * The table shown when the demo ends polls for a key too. Its countdown, already at zero, then
 * reloads with this and runs down again, so a table left up ends the demo again after this many polls.
 */
const REPEAT_DURATION_POLLS = 255;
/** The demo's score table checks for a key this many times before the demo restarts. */
const EXIT_WAITS = 100;
/**
 * What the demo player does. A gesture holds its buttons for `polls` player-action polls (movement
 * and animation can take several frames between them; a tap is one poll), and `weight` is how
 * many of the equally likely draws pick it. The order of the gestures is below and matters: the
 * enemies share the random source.
 */
const GESTURE_VALUES = {
  walkRight: { polls: 7, weight: 3 },
  walkLeft: { polls: 6, weight: 1 },
  jump: { weight: 1 },
  jumpForward: { weight: 1 },
  duck: { polls: 6, weight: 1 },
  upAttack: { weight: 4 },
  forwardAttack: { weight: 2 },
  backAttack: { weight: 3 },
} as const;

/** What the demo player does: the buttons it holds for a number of player-action polls. */
interface Gesture {
  readonly buttons: ButtonSet;
  readonly polls: number;
}

interface WeightedGesture extends Gesture {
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
const walkRight = hold(buttons('right'), GESTURE_VALUES.walkRight);
const walkLeft = hold(buttons('left'), GESTURE_VALUES.walkLeft);
const jump = tap(buttons('up'), GESTURE_VALUES.jump);
const jumpForward = tap(buttons('up', 'right'), GESTURE_VALUES.jumpForward);
const duck = hold(buttons('down'), GESTURE_VALUES.duck);
const upAttack = tap(buttons('up', 'attack'), GESTURE_VALUES.upAttack);
const forwardAttack = tap(buttons('right', 'attack'), GESTURE_VALUES.forwardAttack);
const backAttack = tap(buttons('left', 'attack'), GESTURE_VALUES.backAttack);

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
const DRAWS: readonly Gesture[] = GESTURES.flatMap((gesture) =>
  Array.from({ length: gesture.weight }, () => gesture),
);

/** The demo player's next gesture, drawn with `randomInteger`. */
export function drawGesture(randomInteger: (count: number) => number): Gesture {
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
      const gesture = drawGesture(this.randomInteger);

      this.held = gesture.buttons;
      this.pollsLeft = gesture.polls;
    }

    this.pollsLeft--;

    return this.held;
  }
}

/** The demo: any key or fire leaves it, and its end shows the high-score table. */
export class Demo {
  /**
   * How long the demo, or the table it ends on, still runs: in polls, one per `checkExit`, so a frame
   * of the demo and a wait of the table count alike. See `timeIsUp`.
   */
  private pollsLeft = 0;

  constructor(private readonly game: BadstrGame) {}

  /** The demo starts: it runs for its own length. */
  begin(): void {
    this.pollsLeft = DURATION_POLLS;
  }

  /**
   * One poll of the demo (or of its table): 'to-menu' once a key or fire has left it or its polls ran
   * out and the table was shown. Outside the demo it does nothing.
   */
  async checkExit(): Promise<FlowStep> {
    if (!this.game.components.session.isDemo) {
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
      this.pollsLeft = REPEAT_DURATION_POLLS;

      return false;
    }

    this.pollsLeft--;

    return this.pollsLeft === 0;
  }

  /** End the demo: show the high-score table and wait for a key. */
  async finish(): Promise<void> {
    // The demo's points are nobody's: its table ranks nothing.
    if ((await this.game.highScoreScreen.run(undefined)) === 'to-menu') {
      return;
    }

    for (let remaining = EXIT_WAITS; remaining > 0; remaining--) {
      if ((await this.game.waitFrames(1)) === 'to-menu' || this.game.readFire()) {
        return;
      }
    }
  }
}
