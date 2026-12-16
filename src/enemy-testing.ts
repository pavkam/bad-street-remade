/**
 * What a test of an enemy needs besides `enemy.ts`: the shipped families to play it among, the
 * checks a game makes of the families it is given, and the game to play it in. See
 * docs/authoring-enemies.md.
 */
export { FAMILIES, type ActorFamily } from './game/actors/families.js';
export { checkFamilies } from './game/actors/family-checks.js';
export { GameComponents } from './game/components.js';
export { BadstrGame, type GameEnvironment } from './game/controller.js';
