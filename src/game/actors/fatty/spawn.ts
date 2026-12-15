import { EntityKind } from '../../entities/kinds.js';
import { type ActorSpawn, ENTER_FROM_RIGHT } from '../../entities/entry.js';

export const FATTY_SPAWN = {
  role: EntityKind.Fatty,
  health: 5,
  entry: ENTER_FROM_RIGHT,
} as const satisfies ActorSpawn;
