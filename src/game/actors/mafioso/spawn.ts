import { EntityKind } from '../../entities/kinds.js';
import {
  type ActorSpawn,
  ENTER_AT_OWNER,
  ENTER_FROM_LEFT,
  ENTER_FROM_RIGHT,
} from '../../entities/entry.js';

export const fromRight = {
  role: EntityKind.Mafioso,
  health: 3,
  entry: ENTER_FROM_RIGHT,
  timeoutSteps: 40,
} as const satisfies ActorSpawn;

export const blade = {
  role: EntityKind.MafiosoBlade,
  health: 3,
  entry: ENTER_AT_OWNER,
} as const satisfies ActorSpawn;

export const fromLeft = {
  role: EntityKind.Mafioso,
  health: 4,
  entry: ENTER_FROM_LEFT,
  timeoutSteps: 30,
} as const satisfies ActorSpawn;
