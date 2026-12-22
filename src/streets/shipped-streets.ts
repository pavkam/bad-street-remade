import { validateInteger } from '../utils.js';
import { CLASSIC_STREETS } from './classic-streets.js';
import { bankRow } from './bank-row.js';
import { theStrip } from './the-strip.js';
import { bingoAvenue } from './bingo-avenue.js';
import { thePlaza } from './the-plaza.js';
import type { Street } from './engine/index.js';

/**
 * Every shipped street. The first ten keep their places, so a street's index does not change when
 * another street joins the game; the order they are played in is `SHIPPED_ROUTE`. Today the first
 * ten are the classic ones; one that is lengthened takes its classic's place here.
 */
export const SHIPPED_STREETS: readonly Street[] = [
  ...CLASSIC_STREETS,
  bankRow,
  theStrip,
  bingoAvenue,
  thePlaza,
];

/**
 * The order the shipped streets are played in, as indexes of `SHIPPED_STREETS`: the pizza block,
 * the zoo, the laundromat, the docks, the court, Bank Row, the Ritz, the Strip, the scrapyard, the
 * fair, the noodle bars, Bingo Avenue, the gym and the Plaza. The Plaza is the last: it leads
 * nowhere, and clearing it wins the game.
 */
/* eslint-disable-next-line @typescript-eslint/no-magic-numbers -- one index per stop */
export const SHIPPED_ROUTE: readonly number[] = [0, 1, 2, 3, 4, 10, 5, 11, 6, 8, 7, 12, 9, 13];

/** The street that follows on the shipped route, or nothing after the last one. */
export function nextShippedStreetIndex(index: number): number | undefined {
  validateInteger(index, 'index', 0, SHIPPED_STREETS.length - 1);

  return SHIPPED_ROUTE[SHIPPED_ROUTE.indexOf(index) + 1];
}
