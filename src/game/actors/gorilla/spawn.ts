import { EntityKind } from '../../entities/kinds.js';
import { type ActorSpawn, ENTER_AT_OWNER, enterFacingLeftAt } from '../../entities/entry.js';

export const attack = {
  role: EntityKind.GorillaAttack,
  health: 3,
  entry: ENTER_AT_OWNER,
} as const satisfies ActorSpawn;

export const spawn = {
  role: EntityKind.Gorilla,
  health: 5,
  entry: enterFacingLeftAt(360),
  timeoutSteps: 90,
} as const satisfies ActorSpawn;
