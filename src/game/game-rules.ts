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

const DIRECTION_BUTTONS = { Up: 1, Down: 2, Left: 4, Right: 8 } as const;
const ATTACK_BUTTON = 16;
const DIRECTION_MASK =
  DIRECTION_BUTTONS.Up | DIRECTION_BUTTONS.Down | DIRECTION_BUTTONS.Left | DIRECTION_BUTTONS.Right;

/** The five buttons as bits of a control mask, and the masks that group them. */
export const ControlButton = {
  ...DIRECTION_BUTTONS,
  Attack: ATTACK_BUTTON,
  Horizontal: DIRECTION_BUTTONS.Left | DIRECTION_BUTTONS.Right,
  Direction: DIRECTION_MASK,
  All: DIRECTION_MASK | ATTACK_BUTTON,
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

/** Phases from 0 to 127 move the actor (counting down, 127 never does); 128 and up hold it still. */
const FIRST_IDLE_MOTION_PHASE = 128;

export function isMotionRunning(phase: number): boolean {
  return phase < FIRST_IDLE_MOTION_PHASE;
}

export const FrameState = { Uninitialized: 255 } as const;

/**
 * Where an entity's drawn frame stands. `Pending`: its selector changed, so the frame is looked up
 * once at the next update; `Resolved`: that lookup is done and the frame is kept; `Unused`: the
 * slot holds no actor.
 */
export const FramePhase = { Pending: 0, Resolved: 1, Unused: 255 } as const;

/**
 * Where the attack that holds a linked actor stands. Every writer stores one of these four (the
 * original kept them as the bytes 0, 1, 254 and 255 and compared them by order).
 */
export const LinkedState = {
  /** The attacker has let go of its target. */
  Released: 'released',
  /** Nothing in progress. */
  Idle: 'idle',
  /** An attack has begun and no target has been chosen. */
  Active: 'active',
  /** The attack has chosen its target. */
  Selected: 'selected',
} as const;
export type LinkedState = (typeof LinkedState)[keyof typeof LinkedState];

/** An attack is under way: it has begun, and has not yet let go. */
export function isLinkedAttackInProgress(state: LinkedState): boolean {
  return state === LinkedState.Active || state === LinkedState.Selected;
}

/** The attack has not yet chosen a target, so the held actor may already recover. */
export function canRecoverFromLinkedAttack(state: LinkedState): boolean {
  return state !== LinkedState.Selected;
}

/** The attack has ended or never began. */
export function isLinkedAttackOver(state: LinkedState): boolean {
  return state === LinkedState.Released || state === LinkedState.Idle;
}
