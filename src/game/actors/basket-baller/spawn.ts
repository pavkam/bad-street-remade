import { EntityKind } from '../../entities/kinds.js';
import { type ActorSpawn, ENTER_AT_OWNER, ENTER_FROM_RIGHT } from '../../entities/entry.js';

export const BASKET_BALLER_SPAWN = {
  role: EntityKind.BasketBaller,
  health: 6,
  entry: ENTER_FROM_RIGHT,
} as const satisfies ActorSpawn;

export const BASKETBALL_SPAWN = {
  role: EntityKind.Basketball,
  health: 3,
  entry: ENTER_AT_OWNER,
} as const satisfies ActorSpawn;
