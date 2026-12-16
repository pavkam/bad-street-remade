/** Slots in the entity pool: the player's and the other actors'. */
export const ENTITY_CAPACITY = 5;

/**
 * The slot the player stands in. The player only ever stands in the first slot; between the player's
 * death and the restart another actor can stand there (level 10's final encounter, recorded on DOS).
 * Its spawn is the first of a stage and takes the first free slot of an emptied pool (traced on #1037
 * over 56 spawns of the test runs; the original writes its player-slot cell only there and when it
 * clears the pool).
 */
export const PLAYER_SLOT = 0;

/** At most this many actors may hold shared-variant artwork at once; a spawn waits otherwise. */
export const MAX_SHARED_ASSET_OWNERS = 2;
