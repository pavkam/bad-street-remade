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

const GESTURES = [
  hold(Right, 7, 3),
  hold(Left, 6),
  tap(Up),
  tap(Up | Right),
  hold(Down, 6),
  tap(Up | Attack, 4),
  tap(Right | Attack, 2),
  tap(Left | Attack, 3),
];

// Preserve the draw order as well as the odds, since the enemies share this random source.
const DRAWS: readonly AttractGesture[] = GESTURES.flatMap((gesture) =>
  Array.from({ length: gesture.weight }, () => gesture),
);

/** The demo player's next gesture, drawn with `randomInteger`. */
export function drawAttractGesture(randomInteger: (count: number) => number): AttractGesture {
  return requiredAt(DRAWS, randomInteger(DRAWS.length));
}
