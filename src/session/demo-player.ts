import type { Button } from './index.js';
import { type RandomInteger, requiredAt } from '../utils.js';

/** The game keeps this reader across demos so an interrupted gesture resumes on the next poll. */
export function demoButtons(randomInteger: RandomInteger): () => ReadonlySet<Button> {
  if (typeof randomInteger !== 'function') {
    throw new TypeError('randomInteger must be a function');
  }

  let gesture: (typeof DRAWS)[number] | undefined;
  let pollsLeft = 0;

  return () => {
    if (!gesture || pollsLeft === 0) {
      gesture = requiredAt(DRAWS, randomInteger(DRAWS.length));
      pollsLeft = gesture.polls;
    }

    pollsLeft--;

    return gesture.buttons;
  };
}

const buttons = (...held: Button[]): ReadonlySet<Button> => new Set(held);

// Each weight occupies consecutive draws in this order. The enemies share this random source.
// Durations count player action polls, which can be several frames apart.
const GESTURES = [
  { buttons: buttons('right'), polls: 7, weight: 3 },
  { buttons: buttons('left'), polls: 6, weight: 1 },
  { buttons: buttons('up'), polls: 1, weight: 1 },
  { buttons: buttons('up', 'right'), polls: 1, weight: 1 },
  { buttons: buttons('down'), polls: 6, weight: 1 },
  { buttons: buttons('up', 'attack'), polls: 1, weight: 4 },
  { buttons: buttons('right', 'attack'), polls: 1, weight: 2 },
  { buttons: buttons('left', 'attack'), polls: 1, weight: 3 },
];
const DRAWS = GESTURES.flatMap((gesture) => Array.from({ length: gesture.weight }, () => gesture));
