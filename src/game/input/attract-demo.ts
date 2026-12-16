import { type ButtonName, ButtonSet } from './control-button.js';
import { requiredAt } from '../encoding.js';
import { GameParameters } from '../parameters.js';

/** What the demo player does: the buttons it holds for a number of player-action polls. */
export interface AttractGesture {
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
