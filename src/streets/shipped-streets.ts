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

/**
 * The shipped game visits streets 7, 9, 8, 10 in that order. Street 10 is the last: it leads
 * nowhere, and clearing it wins the game.
 */
export function nextShippedStreetIndex(index: number): number | undefined {
  validateInteger(index, 'index', 0, SHIPPED_STREETS.length - 1);

  if (index === LAST_STREET_INDEX) {
    return undefined;
  }

  return ROUTE_CHANGES[index] ?? index + 1;
}

// Only these positions depart from list order. Keys and destinations are zero-based.
const ROUTE_CHANGES: Readonly<Partial<Record<number, number>>> = { 6: 8, 7: 9, 8: 7 };
const LAST_STREET_INDEX = 9;
