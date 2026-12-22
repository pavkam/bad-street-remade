import { firstStreet } from './street-one.js';
import { secondStreet } from './street-two.js';
import { thirdStreet } from './street-three.js';
import { fourthStreet } from './street-four.js';
import { fifthStreet } from './street-five.js';
import { sixthStreet } from './street-six.js';
import { seventhStreet } from './street-seven.js';
import { eighthStreet } from './street-eight.js';
import { ninthStreet } from './street-nine.js';
import { tenthStreet } from './street-ten.js';
import type { Street } from './engine/index.js';

/**
 * The ten streets of the original game, in its order, at their original length and with their
 * original encounters. They are the record the game is checked against: a street the shipped game
 * lengthens or recasts gets a definition of its own, and its entry here stays as it is.
 */
export const CLASSIC_STREETS: readonly Street[] = [
  firstStreet,
  secondStreet,
  thirdStreet,
  fourthStreet,
  fifthStreet,
  sixthStreet,
  seventhStreet,
  eighthStreet,
  ninthStreet,
  tenthStreet,
];
