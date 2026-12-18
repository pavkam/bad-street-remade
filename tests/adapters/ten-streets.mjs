import { SHIPPED_STREETS } from '../../dist/streets/shipped-streets.js';

/**
 * The game's ten streets, whatever else the shipped list holds: the tests of what they are stay true when a
 * street is added to the list, and a change to one of the ten still fails them.
 */
export const TEN_STREETS = SHIPPED_STREETS.filter(({ id }) => id >= 1 && id <= 10);
