import { ORIGINAL_STREETS } from '../../dist/scenarios/original-streets.js';

/**
 * The ten streets of the original, whatever else the shipped list holds. The pins that say what the
 * original had read these: they stay true when a street is added to the list, and a street of the original
 * that is changed or removed still fails them.
 */
export const ORIGINAL_TEN = ORIGINAL_STREETS.filter(({ id }) => id >= 1 && id <= 10);
