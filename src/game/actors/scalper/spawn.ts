import { EntityKind } from '../../entities/kinds.js';
import {
  type ActorSpawn,
  type EnemyCast,
  ENTER_FROM_LEFT,
  enterFacingLeftAt,
} from '../../entities/entry.js';
import { ENTER_FROM_RIGHT_X } from '../../world/playfield.js';

/** The scalper enters this far nearer the street than the usual entry from the right. */
const SCALPER_ENTRY_NEARER_UNITS = 40;

export const invisible = {
  role: EntityKind.InvisibleScalper,
  health: 3,
  entry: ENTER_FROM_LEFT,
} as const satisfies ActorSpawn;

export const spawn = {
  role: EntityKind.Scalper,
  health: 10,
  entry: enterFacingLeftAt(ENTER_FROM_RIGHT_X - SCALPER_ENTRY_NEARER_UNITS),
  timeoutSeconds: 2.56,
} as const satisfies ActorSpawn;

/** How the scalper enters a street. */
export const scalper: EnemyCast = {
  entries: { right: spawn },
};
