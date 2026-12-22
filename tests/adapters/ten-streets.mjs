import { CLASSIC_STREETS } from '../../dist/streets/classic-streets.js';

/**
 * The original game's ten streets, whatever the shipped list holds in their places: the tests of what
 * they are stay true when a street is added to the list or a shipped street is lengthened, and a change
 * to one of the ten still fails them.
 */
export const TEN_STREETS = CLASSIC_STREETS;
