import { SHIPPED_STREETS } from './shipped-streets.js';
import { longFirstStreet } from './street-one-long.js';
import type { Street } from './engine/index.js';

/**
 * The streets the page plays: the shipped list, place for place and on the same route, with each
 * street that has been lengthened standing where its classic stood. A street not yet lengthened is
 * the shipped one.
 */
export const LONG_STREETS: readonly Street[] = [longFirstStreet, ...SHIPPED_STREETS.slice(1)];
