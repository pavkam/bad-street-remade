import { EntityKind } from '../../entities/kinds.js';
import {
  type ActorSpawn,
  type EnemyCast,
  ENTER_FROM_LEFT,
  enterFacingLeftAt,
} from '../../entities/entry.js';

export const invisible = {
  role: EntityKind.InvisibleScalper,
  health: 3,
  entry: ENTER_FROM_LEFT,
} as const satisfies ActorSpawn;

export const spawn = {
  role: EntityKind.Scalper,
  health: 10,
  entry: enterFacingLeftAt(340),
  timeoutSeconds: 2.56,
} as const satisfies ActorSpawn;

/** How the scalper enters a street. */
export const scalper: EnemyCast = {
  entries: { right: spawn },
};
