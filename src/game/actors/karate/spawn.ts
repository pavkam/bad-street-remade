import { EntityKind } from '../../entities/kinds.js';
import {
  type ActorSpawn,
  type EnemyCast,
  ENTER_AT_OWNER,
  ENTER_FROM_RIGHT,
} from '../../entities/entry.js';

export const spawn = {
  role: EntityKind.KarateGuy,
  health: 4,
  entry: ENTER_FROM_RIGHT,
  timeoutSeconds: 25.6,
} as const satisfies ActorSpawn;

export const hands = {
  role: EntityKind.KarateHands,
  health: 3,
  entry: ENTER_AT_OWNER,
} as const satisfies ActorSpawn;

/** How the karateGuy enters a street. */
export const karateGuy: EnemyCast = {
  entries: { right: spawn },
};
