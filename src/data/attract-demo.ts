import { ControlButton } from '../game/input/control-button.js';

const { Up, Down, Left, Right, Attack } = ControlButton;

// Each draw chooses a gesture. A hold lasts this many player-action polls;
// movement and animation can take several game updates between those polls.
const gestures = [
  { buttons: Right, polls: 7, weight: 3 },
  { buttons: Left, polls: 6, weight: 1 },
  { buttons: Up, polls: 1, weight: 1 },
  { buttons: Up | Right, polls: 1, weight: 1 },
  { buttons: Down, polls: 6, weight: 1 },
  { buttons: Up | Attack, polls: 1, weight: 4 },
  { buttons: Right | Attack, polls: 1, weight: 2 },
  { buttons: Left | Attack, polls: 1, weight: 3 },
] as const;

// Preserve the draw order as well as the odds, since the enemies share this random source.
export const attractDemoChoices = gestures.flatMap((gesture) =>
  Array.from({ length: gesture.weight }, () => gesture),
);
