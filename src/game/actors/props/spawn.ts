import { EntityKind } from '../../entities/kinds.js';
import { type ActorSpawn, ENTER_AT_OWNER } from '../../entities/entry.js';

export const speechBubble = {
  role: EntityKind.SpeechBubble,
  health: 3,
  entry: ENTER_AT_OWNER,
  timeoutSeconds: 0.96,
} as const satisfies ActorSpawn;

export const flyingHeart = {
  role: EntityKind.FlyingHeart,
  health: 3,
  entry: ENTER_AT_OWNER,
} as const satisfies ActorSpawn;

export const invisibleProjectile = {
  role: EntityKind.InvisibleProjectile,
  health: 3,
  entry: ENTER_AT_OWNER,
} as const satisfies ActorSpawn;

export const bomb = {
  role: EntityKind.Bomb,
  health: 3,
  entry: ENTER_AT_OWNER,
} as const satisfies ActorSpawn;
