export const ENTITY_CAPACITY = 5;
export const MAX_PLAYER_LIVES = 5;
export const ENTITY_TIMEOUT_PRESCALER = 16;
export const MAX_SHARED_ASSET_OWNERS = 2;
/** Distance from a lane's baseline to the ground line of an actor standing in it. */
export const LANE_BAND_HEIGHT = 42;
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

export const ControlButton = {
  Up: 1,
  Down: 2,
  Left: 4,
  Right: 8,
  Attack: 16,
  Horizontal: 12,
  Direction: 15,
  All: 31,
} as const;
export const SoundSequence = { None: 0, Music: 1, ExtraLife: 4 } as const;

export enum Facing {
  Right = 0,
  Left = 1,
}
/**
 * How an actor is kept inside the playfield (`boundaryMode`). Modes from EdgeBound up keep the
 * actor between the playfield edges; modes below only track it off screen.
 */
export const BoundaryMode = {
  /** Not kept between the edges; an actor coming back from off screen stops where it re-enters. */
  None: 0,
  /** Not kept between the edges; an actor coming back from off screen re-enters turned round. */
  Offscreen: 1,
  /** Kept between the playfield edges; at an edge it turns around and raises the scene response. */
  EdgeBound: 2,
  /** Kept between the playfield edges; at an edge it stops instead of turning. */
  StopAtEdge: 3,
} as const;
/**
 * An actor's heading as a signed horizontal step: +1 steps right, -1 steps left. The original
 * kept it as a byte, 0 for right and 255 for left, and a fresh actor's 0 is a heading to the right.
 */
export const ActorDirection = { Right: 1, Left: -1 } as const;
export enum ActionMode {
  Interruptible = 0,
  ForcedOnly = 1,
  Locked = 2,
}
export const MotionPhase = { Continuous: 127, Inactive: 255 } as const;
export const FrameState = { Uninitialized: 255 } as const;
