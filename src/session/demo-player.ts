import type { Button } from '../keyboard/index.js';
import { type RandomInteger, requiredAt } from '../utils.js';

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
  readonly buttons: ReadonlySet<Button>;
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
  buttons: ReadonlySet<Button>,
  { polls, weight = 1 }: { polls: number; weight?: number },
): WeightedGesture => ({
  buttons,
  polls,
  weight,
});
/** Presses the buttons for a single poll. */
const tap = (
  buttons: ReadonlySet<Button>,
  { weight = 1 }: { weight?: number } = {},
): WeightedGesture => hold(buttons, { polls: 1, weight });

const buttons = (...held: Button[]): ReadonlySet<Button> => new Set(held);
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
  private held: ReadonlySet<Button> = new Set();

  constructor(private readonly randomInteger: RandomInteger) {}

  /** The buttons held at this poll. */
  readButtons(): ReadonlySet<Button> {
    if (this.pollsLeft === 0) {
      const gesture = drawGesture(this.randomInteger);

      this.held = gesture.buttons;
      this.pollsLeft = gesture.polls;
    }

    this.pollsLeft--;

    return this.held;
  }
}
