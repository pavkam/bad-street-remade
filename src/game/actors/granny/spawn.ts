import { EntityKind } from '../../entities/kinds.js';
import {
  type ActorSpawn,
  ENTER_AT_OWNER,
  ENTER_FROM_LEFT,
  ENTER_FROM_RIGHT,
} from '../../entities/entry.js';

export const GRANNY_FROM_RIGHT_SPAWN = {
  role: EntityKind.Granny,
  health: 4,
  entry: ENTER_FROM_RIGHT,
  timeoutSteps: 15,
} as const satisfies ActorSpawn;

export const GRANNY_FROM_LEFT_SPAWN = {
  role: EntityKind.Granny,
  health: 3,
  entry: ENTER_FROM_LEFT,
  timeoutSteps: 20,
} as const satisfies ActorSpawn;

export const GRANNY_PURSE_SPAWN = {
  role: EntityKind.GrannyPurse,
  health: 3,
  entry: ENTER_AT_OWNER,
} as const satisfies ActorSpawn;
