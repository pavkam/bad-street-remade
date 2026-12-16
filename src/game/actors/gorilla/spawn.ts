import { EntityKind } from '../../entities/kinds.js';
import {
  type ActorSpawn,
  type EnemyCast,
  ENTER_AT_OWNER,
  enterFacingLeftAt,
} from '../../entities/entry.js';
import { ENTER_FROM_RIGHT_X } from '../../world/playfield.js';

/** The gorilla enters this far nearer the street than the usual entry from the right. */
const GORILLA_ENTRY_NEARER_UNITS = 20;

export const attack = {
  role: EntityKind.GorillaAttack,
  health: 3,
  entry: ENTER_AT_OWNER,
} as const satisfies ActorSpawn;

export const spawn = {
  role: EntityKind.Gorilla,
  health: 5,
  entry: enterFacingLeftAt(ENTER_FROM_RIGHT_X - GORILLA_ENTRY_NEARER_UNITS),
  timeoutSeconds: 28.8,
} as const satisfies ActorSpawn;

/** How the gorilla enters a street. */
export const gorilla: EnemyCast = {
  entries: { right: spawn },
};
