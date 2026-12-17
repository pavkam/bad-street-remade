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
import type { Street } from './street.js';

/**
 * The ten streets of the original game, by the street's number in the original's content table.
 * The displayed stage number advances independently, following each street's `nextId`. A game with
 * no streets of its own plays these; one that adds a street spreads them.
 */
export const SHIPPED_STREETS: readonly Street[] = [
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
