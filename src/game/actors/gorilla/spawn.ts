import { EntityKind } from '../../entities/kinds.js';
import {
  type ActorSpawn,
  type EnemyCast,
  ENTER_AT_OWNER,
  enterFacingLeftAt,
} from '../../entities/entry.js';

export const attack = {
  role: EntityKind.GorillaAttack,
  health: 3,
  entry: ENTER_AT_OWNER,
} as const satisfies ActorSpawn;

export const spawn = {
  role: EntityKind.Gorilla,
  health: 5,
  entry: enterFacingLeftAt(360),
  timeoutSeconds: 28.8,
} as const satisfies ActorSpawn;

/** How the gorilla enters a street. */
export const gorilla: EnemyCast = {
  entries: { right: spawn },
};
