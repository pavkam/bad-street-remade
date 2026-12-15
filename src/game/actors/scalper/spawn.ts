import { EntityKind } from '../../entities/kinds.js';
import { type ActorSpawn, ENTER_FROM_LEFT, enterFacingLeftAt } from '../../entities/entry.js';

export const INVISIBLE_SCALPER_SPAWN = {
  role: EntityKind.InvisibleScalper,
  health: 3,
  entry: ENTER_FROM_LEFT,
} as const satisfies ActorSpawn;

export const SCALPER_SPAWN = {
  role: EntityKind.Scalper,
  health: 10,
  entry: enterFacingLeftAt(340),
  timeoutSteps: 8,
} as const satisfies ActorSpawn;
