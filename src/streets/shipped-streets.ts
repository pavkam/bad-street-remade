import { validateInteger } from '../utils.js';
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

/** Street selection uses this list's positions. The menu displays each index plus one. */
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

/** The shipped game visits streets 7, 9, 8, 10 in that order, then loops back to street 6. */
export function nextShippedStreetIndex(index: number): number {
  validateInteger(index, 'index', 0, SHIPPED_STREETS.length - 1);

  return ROUTE_CHANGES[index] ?? index + 1;
}

// Only these positions depart from list order. Keys and destinations are zero-based.
const ROUTE_CHANGES: Readonly<Partial<Record<number, number>>> = { 6: 8, 7: 9, 8: 7, 9: 5 };
