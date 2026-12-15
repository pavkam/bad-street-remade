import { EntityKind } from '../../entities/kinds.js';
import {
  type ActorSpawn,
  ENTER_AT_OWNER,
  ENTER_FROM_LEFT,
  ENTER_FROM_RIGHT,
} from '../../entities/entry.js';

export const MAFIOSO_FROM_RIGHT_SPAWN = {
  role: EntityKind.Mafioso,
  health: 3,
  entry: ENTER_FROM_RIGHT,
  timeoutSteps: 40,
} as const satisfies ActorSpawn;

export const MAFIOSO_BLADE_SPAWN = {
  role: EntityKind.MafiosoBlade,
  health: 3,
  entry: ENTER_AT_OWNER,
} as const satisfies ActorSpawn;

export const MAFIOSO_FROM_LEFT_SPAWN = {
  role: EntityKind.Mafioso,
  health: 4,
  entry: ENTER_FROM_LEFT,
  timeoutSteps: 30,
} as const satisfies ActorSpawn;
