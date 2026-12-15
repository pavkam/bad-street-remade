import { EntityKind } from '../../entities/kinds.js';
import {
  type ActorSpawn,
  ENTER_AT_OWNER,
  ENTER_FROM_LEFT,
  ENTER_FROM_RIGHT,
} from '../../entities/entry.js';

export const fromRight = {
  role: EntityKind.Granny,
  health: 4,
  entry: ENTER_FROM_RIGHT,
  timeoutSteps: 15,
} as const satisfies ActorSpawn;

export const fromLeft = {
  role: EntityKind.Granny,
  health: 3,
  entry: ENTER_FROM_LEFT,
  timeoutSteps: 20,
} as const satisfies ActorSpawn;

export const purse = {
  role: EntityKind.GrannyPurse,
  health: 3,
  entry: ENTER_AT_OWNER,
} as const satisfies ActorSpawn;
