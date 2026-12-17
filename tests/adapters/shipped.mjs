// What the game used to export for its own tables and tests, derived from the built-in families and
// streets: no part of the game reads these; tests do.
import { FAMILIES } from '../../dist/units/families.js';
import { unitClassesOf, spawnsOf } from '../../dist/units/cast.js';

/** The built-in class of every kind of unit. */
export const UNIT_CLASSES = unitClassesOf(FAMILIES);

/** The built-in spawn presets, by preset name. */
export const actorSpawns = spawnsOf(FAMILIES);
