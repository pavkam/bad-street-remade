import { EntityKind } from '../../entities/kinds.js';
import { type ActorSpawn, enterFacingRightAt } from '../../entities/entry.js';

/**
 * The player's record starts beyond the wrap limit of the player's range (364), so its first
 * motion step places it at the street's left limit (24).
 */
const PLAYER_START_X = 460;

export const PLAYER_SPAWN = {
  role: EntityKind.Player,
  health: 10,
  entry: enterFacingRightAt(PLAYER_START_X),
} as const satisfies ActorSpawn;
