import { Facing } from './motion-rules.js';

/** Where an actor first stands, in scene units, and which way it faces. */
export interface EntryPosition {
  readonly sceneX: number;
  readonly facing: Facing;
}

/** What a preset spawns: the kind, its health, where it enters and how long it waits. */
export interface ActorSpawn {
  /** The entity kind (an EntityKind, or a kind registered beside the built-in ones). */
  readonly role: number;
  readonly health: number;
  readonly entry: EntryPosition;
  /** One timeout step elapses every sixteen entity updates. Omit it for actors without a timer. */
  readonly timeoutSteps?: number;
}

/**
 * Scene x (two units per pixel) of the street's off-screen band. EntityMotion treats an opponent
 * as outside the street once its near edge is below 24 or at 432 and above, or its far edge at 336
 * and above, and as having left by the right or the left side at x of 390 and above (see
 * OPPONENT_RIGHT_LIMIT, OPPONENT_LEFT_LIMIT and OFFSCREEN_TURN_THRESHOLD there). Both entry
 * points lie in that band, one either side of the 390 turning point.
 */
const RIGHT_EDGE_X = 380;
const LEFT_EDGE_X = 400;

/** Just past the street's right edge: the opponent walks in facing left. */
export const ENTER_FROM_RIGHT: EntryPosition = { sceneX: RIGHT_EDGE_X, facing: Facing.Left };
/** Just past the street's left edge: the opponent walks in facing right. */
export const ENTER_FROM_LEFT: EntryPosition = { sceneX: LEFT_EDGE_X, facing: Facing.Right };
/** Linked actors start at zero before their owner positions them. */
export const ENTER_AT_OWNER: EntryPosition = { sceneX: 0, facing: Facing.Right };
/** An actor that walks in facing left from somewhere inside the right edge band. */
export const enterFacingLeftAt = (sceneX: number): EntryPosition => ({
  sceneX,
  facing: Facing.Left,
});
/** An actor that appears facing right at a given place (the player's start). */
export const enterFacingRightAt = (sceneX: number): EntryPosition => ({
  sceneX,
  facing: Facing.Right,
});
