import { EntityKind } from '../../entities/kinds.js';
import { type ActorSpawn, type EnemyCast, ENTER_FROM_RIGHT } from '../../entities/entry.js';

export const spawn = {
  role: EntityKind.Fatty,
  health: 5,
  entry: ENTER_FROM_RIGHT,
} as const satisfies ActorSpawn;

/** How the fatty enters a street. */
export const fatty: EnemyCast = {
  entries: { right: spawn },
};
