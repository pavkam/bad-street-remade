import { EntityKind } from '../../entities/kinds.js';
import { type ActorSpawn, ENTER_AT_OWNER } from '../../entities/entry.js';

export const SPEECH_BUBBLE_SPAWN = {
  role: EntityKind.SpeechBubble,
  health: 3,
  entry: ENTER_AT_OWNER,
  timeoutSteps: 3,
} as const satisfies ActorSpawn;

export const FLYING_HEART_SPAWN = {
  role: EntityKind.FlyingHeart,
  health: 3,
  entry: ENTER_AT_OWNER,
} as const satisfies ActorSpawn;

export const INVISIBLE_PROJECTILE_SPAWN = {
  role: EntityKind.InvisibleProjectile,
  health: 3,
  entry: ENTER_AT_OWNER,
} as const satisfies ActorSpawn;

export const BOMB_SPAWN = {
  role: EntityKind.Bomb,
  health: 3,
  entry: ENTER_AT_OWNER,
} as const satisfies ActorSpawn;
