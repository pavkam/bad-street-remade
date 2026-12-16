// What the game used to export for its own tables and tests, derived from the built-in families and
// streets: no part of the game reads these; tests do.
import { FAMILIES } from '../../dist/game/actors/families.js';
import { actorClassesOf, spawnsOf } from '../../dist/game/actors/family-tables.js';

/** The built-in actor class of every entity kind. */
export const ACTOR_CLASSES = actorClassesOf(FAMILIES);

/** The built-in spawn presets, by preset name. */
export const actorSpawns = spawnsOf(FAMILIES);
