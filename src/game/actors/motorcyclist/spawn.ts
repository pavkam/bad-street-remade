import { EntityKind } from '../../entities/kinds.js';
import { type ActorSpawn, type EnemyCast, ENTER_FROM_LEFT } from '../../entities/entry.js';

export const spawn = {
  role: EntityKind.Motorcyclist,
  health: 10,
  entry: ENTER_FROM_LEFT,
} as const satisfies ActorSpawn;

/** How the motorcyclist enters a street. */
export const motorcyclist: EnemyCast = {
  entries: { left: spawn },
};
