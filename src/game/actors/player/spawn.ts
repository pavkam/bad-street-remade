import { EntityKind } from '../../entities/kinds.js';
import { type ActorSpawn, enterFacingRightAt } from '../../entities/entry.js';
import { PLAYER_START_X } from '../../world/playfield.js';

export const spawn = {
  role: EntityKind.Player,
  health: 10,
  entry: enterFacingRightAt(PLAYER_START_X),
} as const satisfies ActorSpawn;
