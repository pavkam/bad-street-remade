/**
 * What an author needs to write an enemy, from one import: `enemy` and the words its moves are
 * written in. See docs/authoring-enemies.md.
 */
export { companion, enemy } from './game/actors/enemy.js';
export { Impact } from './game/actors/action.js';
export { CombatantActor } from './game/actors/combatant.js';
export type { ActorSequence } from './game/actors/actor.js';
export { step } from './game/actors/shared/frames.js';
export { SoundCueId } from './game/audio/sound-cues.js';
export { ActorSize } from './game/entities/street-room.js';
