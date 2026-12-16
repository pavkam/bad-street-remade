// What the game used to export for its own tables and tests, derived from the built-in families and
// streets: no part of the game reads these; tests do.
import { FAMILIES } from '../../dist/game/actors/families.js';
import { actorClassesOf, spawnsOf } from '../../dist/game/actors/family-tables.js';
import { ORIGINAL_SCENARIOS } from '../../dist/scenarios/original-streets.js';

/** The built-in actor class of every entity kind. */
export const ACTOR_CLASSES = actorClassesOf(FAMILIES);

/** The built-in spawn presets, by preset name. */
export const actorSpawns = spawnsOf(FAMILIES);

/** The definitions of the ten original streets, in order. */
export const STREET_DEFINITIONS = ORIGINAL_SCENARIOS.map((scenario) => scenario.definition);
