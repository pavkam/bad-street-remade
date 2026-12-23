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
 * The first ten streets at the length of a short walk. The page plays each at twice the length, with
 * encounters of its own (`long-streets.ts`), which builds on the definition here.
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
