import { EntityKind } from '../../entities/kinds.js';
import { type ActorSpawn, type EnemyCast, ENTER_FROM_LEFT } from '../../entities/entry.js';

/** The bulldog trots in from the left edge, and gives up after a while. */
export const spawn = {
  role: EntityKind.Bulldog,
  health: 5,
  entry: ENTER_FROM_LEFT,
  timeoutSeconds: 9.6,
} as const satisfies ActorSpawn;

/** How the bulldog enters a street. */
export const bulldog: EnemyCast = {
  // The bulldog trots in from the left edge.
  entries: { left: spawn },
};
