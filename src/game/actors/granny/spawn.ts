import { EntityKind } from '../../entities/kinds.js';
import {
  type ActorSpawn,
  type EnemyCast,
  ENTER_AT_OWNER,
  ENTER_FROM_LEFT,
  ENTER_FROM_RIGHT,
} from '../../entities/entry.js';

export const fromRight = {
  role: EntityKind.Granny,
  health: 4,
  entry: ENTER_FROM_RIGHT,
  timeoutSeconds: 4.8,
} as const satisfies ActorSpawn;

export const fromLeft = {
  role: EntityKind.Granny,
  health: 3,
  entry: ENTER_FROM_LEFT,
  timeoutSeconds: 6.4,
} as const satisfies ActorSpawn;

export const purse = {
  role: EntityKind.GrannyPurse,
  health: 3,
  entry: ENTER_AT_OWNER,
} as const satisfies ActorSpawn;

/** How the granny enters a street. */
export const granny: EnemyCast = {
  // The original has two entries that differ in side, health (4 and 3) and timeout (15 and 20).
  entries: { right: fromRight, left: fromLeft },
};
