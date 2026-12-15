import { EntityKind } from '../../entities/kinds.js';
import { type ActorSpawn, ENTER_AT_OWNER, ENTER_FROM_RIGHT } from '../../entities/entry.js';

export const KARATE_GUY_SPAWN = {
  role: EntityKind.KarateGuy,
  health: 4,
  entry: ENTER_FROM_RIGHT,
  timeoutSteps: 80,
} as const satisfies ActorSpawn;

export const KARATE_HANDS_SPAWN = {
  role: EntityKind.KarateHands,
  health: 3,
  entry: ENTER_AT_OWNER,
} as const satisfies ActorSpawn;
