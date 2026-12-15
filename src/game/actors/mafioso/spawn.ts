import { EntityKind } from '../../entities/kinds.js';
import {
  type ActorSpawn,
  type EnemyCast,
  ENTER_AT_OWNER,
  ENTER_FROM_LEFT,
  ENTER_FROM_RIGHT,
} from '../../entities/entry.js';

export const fromRight = {
  role: EntityKind.Mafioso,
  health: 3,
  entry: ENTER_FROM_RIGHT,
  timeoutSeconds: 12.8,
} as const satisfies ActorSpawn;

export const blade = {
  role: EntityKind.MafiosoBlade,
  health: 3,
  entry: ENTER_AT_OWNER,
} as const satisfies ActorSpawn;

export const fromLeft = {
  role: EntityKind.Mafioso,
  health: 4,
  entry: ENTER_FROM_LEFT,
  timeoutSeconds: 9.6,
} as const satisfies ActorSpawn;

/** How the mafioso enters a street. */
export const mafioso: EnemyCast = {
  // The original has two entries that differ in side, health (3 and 4) and timeout (40 and 30).
  entries: { right: fromRight, left: fromLeft },
};
