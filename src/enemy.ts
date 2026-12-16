/**
 * What an author needs to write an enemy, from one import: `enemy` and the words its moves are
 * written in. See docs/authoring-enemies.md.
 */
export { companion, enemy } from './game/actors/enemy.js';
export {
  type ActionSelection,
  type FamilyBehaviors,
  type FamilyImpacts,
  type FamilySignals,
  Impact,
  SpawnBehavior,
} from './game/actors/action.js';
export { type ActorSequence, type Starts } from './game/actors/actor.js';
export { CombatantActor } from './game/actors/combatant.js';
export { standardExit, standardWalk, fourFrameExit } from './game/actors/combat/locomotion.js';
export { EffectActor } from './game/actors/effect.js';
export { ProjectileActor } from './game/actors/props/projectile-actor.js';
export { step } from './game/actors/shared/frames.js';
export { SoundCueId } from './game/audio/sound-cues.js';
export { ActorSize } from './game/playfield/actor-size.js';
export {
  type ActorSpawn,
  ENTER_AT_OWNER,
  ENTER_FROM_LEFT,
  ENTER_FROM_RIGHT,
  type EnemyCast,
} from './game/actors/entry.js';
export { ActorKind } from './game/actors/kinds.js';
export { Interruption } from './game/playfield/slots.js';
export { Facing } from './game/playfield/motion-rules.js';
