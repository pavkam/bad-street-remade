import { ControlButton } from './control-button.js';
import { requiredAt } from '../encoding.js';

const { Up, Down, Left, Right, Attack } = ControlButton;

/** What the demo player does: the buttons it holds for a number of player-action polls. */
export interface AttractGesture {
  readonly buttons: number;
  readonly polls: number;
}

interface WeightedGesture extends AttractGesture {
  /** How many of the equally likely draws pick this gesture. */
  readonly weight: number;
}

/**
 * Holds the buttons for `polls` player-action polls; movement and animation can take several game
 * updates between those polls.
 */
const hold = (buttons: number, polls: number, weight = 1): WeightedGesture => ({
  buttons,
  polls,
  weight,
});
/** Presses the buttons for a single poll. */
const tap = (buttons: number, weight = 1): WeightedGesture => hold(buttons, 1, weight);

const walkRight = hold(Right, 7, 3);
const walkLeft = hold(Left, 6);
const jump = tap(Up);
const jumpForward = tap(Up | Right);
const duck = hold(Down, 6);
const upAttack = tap(Up | Attack, 4);
const forwardAttack = tap(Right | Attack, 2);
const backAttack = tap(Left | Attack, 3);

/**
 * The gestures in the order of the original's table. The order matters: a draw picks by position
 * (see `DRAWS`), and the enemies share the random source, so a reorder changes the demo's moves.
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
