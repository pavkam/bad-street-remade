import { EntityKind } from '../../entities/kinds.js';
import {
  type ActorSpawn,
  type EnemyCast,
  ENTER_AT_OWNER,
  ENTER_FROM_RIGHT,
} from '../../entities/entry.js';

export const spawn = {
  role: EntityKind.BasketBaller,
  health: 6,
  entry: ENTER_FROM_RIGHT,
} as const satisfies ActorSpawn;

export const ball = {
  role: EntityKind.Basketball,
  health: 3,
  entry: ENTER_AT_OWNER,
} as const satisfies ActorSpawn;

/** How the basketBaller enters a street. */
export const basketBaller: EnemyCast = {
  entries: { right: spawn },
};
