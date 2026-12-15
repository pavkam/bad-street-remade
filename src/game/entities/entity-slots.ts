/** Slots in the entity pool: the player's and the other actors'. */
export const ENTITY_CAPACITY = 5;

/** Entity timeouts count down once every this many updates. */
export const ENTITY_TIMEOUT_PRESCALER = 16;

/** At most this many actors may hold shared-variant artwork at once; a spawn waits otherwise. */
export const MAX_SHARED_ASSET_OWNERS = 2;

/**
 * The roles with a fixed meaning. A slot holds an entity kind, or `Unused` when it is free.
 * The original tested the high bit of the role byte, but the only high-bit value any writer stores
 * is `Unused` (release, session setup and removal write it; spawning writes a kind below 128), so
 * the test is plain equality. Writers: actor.ts remove, assets.ts release, scene/setup.ts reset.
 */
export const EntityRole = { Player: 0, Unused: 0xff } as const;

/** Whether the slot is free. */
export function isUnusedEntityRole(role: number): boolean {
  return role === EntityRole.Unused;
}
