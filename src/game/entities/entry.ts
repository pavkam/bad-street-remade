import { GameParameters } from '../parameters.js';
import type { EntityKind } from './kinds.js';
import { Facing } from './motion-rules.js';
import { seconds } from '../units.js';

/**
 * Where an actor first stands, in world units along the street, and which way it faces. Authors
 * take it from ENTER_FROM_RIGHT, ENTER_FROM_LEFT or ENTER_AT_OWNER rather than write a number.
 */
export interface EntryPosition {
  readonly x: number;
  readonly facing: Facing;
}

/** What a preset spawns: the kind, its health, where it enters and how long it waits. */
export interface ActorSpawn {
  /** The entity kind (an EntityKind, or a kind registered beside the built-in ones). */
  readonly role: EntityKind;
  readonly health: number;
  readonly entry: EntryPosition;
  /**
   * How long the actor waits before the street's timer sends it away, in seconds; the engine counts
   * it in steps of sixteen updates, so it must be a whole number of steps (multiples of 0.32).
   * Omit it for actors without a timer.
   */
  readonly timeoutSeconds?: number;
}

/** The timeout steps of a spawn's timeout in seconds, which must be a whole number of steps. */
export function timeoutSteps(timeoutSeconds: number): number {
  const steps = seconds(timeoutSeconds) / GameParameters.entities.timeoutStepUpdates;

  if (!Number.isInteger(steps)) {
    throw new RangeError(
      `A timeout of ${String(timeoutSeconds)} seconds is not a whole number of ${String(GameParameters.entities.timeoutStepUpdates)}-update steps`,
    );
  }

  return steps;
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
export const ENTER_FROM_RIGHT: EntryPosition = { x: RIGHT_EDGE_X, facing: Facing.Left };
/** Just past the street's left edge: the opponent walks in facing right. */
export const ENTER_FROM_LEFT: EntryPosition = { x: LEFT_EDGE_X, facing: Facing.Right };
/** Linked actors start at zero before their owner positions them. */
export const ENTER_AT_OWNER: EntryPosition = { x: 0, facing: Facing.Right };
/** An actor that walks in facing left from somewhere inside the right edge band. */
export const enterFacingLeftAt = (x: number): EntryPosition => ({
  x,
  facing: Facing.Left,
});
/** An actor that appears facing right at a given place (the player's start). */
export const enterFacingRightAt = (x: number): EntryPosition => ({
  x,
  facing: Facing.Right,
});

/** The edge of the street an enemy walks in from. */
export type EntrySide = 'right' | 'left';

/**
 * How an enemy family can enter a street: one spawn per edge it uses. A family that enters from
 * one edge only lists that one; a family with two (the mafioso and the granny, whose original
 * entries differ in health and timeout as well as in side) lists both.
 */
export interface EnemyCast {
  readonly entries: Readonly<Partial<Record<EntrySide, ActorSpawn>>>;
}

/** The spawn of `cast` for an edge; the edge may be left out only when the family has one entry. */
export function castEntry(cast: EnemyCast, from?: EntrySide): ActorSpawn {
  const sides = Object.keys(cast.entries) as EntrySide[];
  const side = from ?? (sides.length === 1 ? sides[0] : undefined);
  const spawn = side === undefined ? undefined : cast.entries[side];

  if (spawn === undefined) {
    throw new RangeError(`The enemy cast has no entry ${from ?? '(unspecified)'}`);
  }

  return spawn;
}
