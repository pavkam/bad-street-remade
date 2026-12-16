import { EntityKind } from '../../entities/kinds.js';
import { type ActorSpawn, enterFacingRightAt } from '../../entities/entry.js';
import { GameParameters } from '../../parameters.js';
import { PLAYER_START_X } from '../../world/playfield.js';

export const spawn = {
  role: EntityKind.Player,
  health: GameParameters.player.maxHealth,
  entry: enterFacingRightAt(PLAYER_START_X),
} as const satisfies ActorSpawn;
