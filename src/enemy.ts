/**
 * What an author needs to write an enemy, from one import: `enemy` and the words its moves are
 * written in. See docs/authoring-enemies.md.
 */
export { companion, enemy } from './actors/enemy.js';
export {
  type ActionSelection,
  type FamilyBehaviors,
  type FamilyImpacts,
  type FamilySignals,
  Impact,
  SpawnBehavior,
} from './actors/action.js';
export { type ActorSequence, type Starts } from './actors/actor.js';
export { CombatantActor } from './actors/combatant.js';
export { standardExit, standardWalk, fourFrameExit } from './actors/combat/locomotion.js';
export { EffectActor } from './actors/effect.js';
export { ProjectileActor } from './actors/projectile.js';
export { step } from './actors/shared/frames.js';
export { SoundCueId } from './audio/sound-cues.js';
export { ActorSize } from './playfield/actor-size.js';
export {
  type ActorSpawn,
  ENTER_AT_OWNER,
  ENTER_FROM_LEFT,
  ENTER_FROM_RIGHT,
  type EnemyCast,
} from './actors/entry.js';
export { ActorKind } from './actors/kinds.js';
export { Interruption } from './playfield/slots.js';
export { Facing } from './playfield/motion-rules.js';
