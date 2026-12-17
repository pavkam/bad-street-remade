import { GameParameters } from '../parameters.js';
import type { ActorKind } from './kinds.js';
import { Facing } from './facing.js';
import { ENTER_FROM_LEFT_X, ENTER_FROM_RIGHT_X } from './landmarks.js';
import { SpawnBehavior } from './action.js';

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
  /** The actor kind (an ActorKind, or a kind registered beside the built-in ones). */
  readonly role: ActorKind;
  readonly health: number;
  readonly entry: EntryPosition;
  /**
   * How many frames the actor stays before the street's timer sends it away, a multiple of 16: the timers
   * step together (`GameParameters.enemies.timeoutStepFrames`). Omit it for actors without a timer.
   */
  readonly timeoutFrames?: number;
}

/** The timer steps of a spawn's timeout, which must be a whole number of them. */
export function timeoutSteps(timeoutFrames: number): number {
  const steps = timeoutFrames / GameParameters.enemies.timeoutStepFrames;

  if (!Number.isInteger(steps)) {
    throw new RangeError(
      `A timeout of ${String(timeoutFrames)} frames is not a multiple of ${String(GameParameters.enemies.timeoutStepFrames)}`,
    );
  }

  return steps;
}

/** Just past the street's right edge: the opponent walks in facing left. */
export const ENTER_FROM_RIGHT: EntryPosition = { x: ENTER_FROM_RIGHT_X, facing: Facing.Left };
/** Just past the street's left edge: the opponent walks in facing right. */
export const ENTER_FROM_LEFT: EntryPosition = { x: ENTER_FROM_LEFT_X, facing: Facing.Right };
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
  const [onlySide] = sides;
  const side = from ?? (sides.length === 1 ? onlySide : undefined);
  const spawn = side === undefined ? undefined : cast.entries[side];

  if (spawn === undefined) {
    throw new RangeError(`The enemy cast has no entry ${from ?? '(unspecified)'}`);
  }

  return spawn;
}

/*
 * How enemies come onto the street, the same on every street. They name the side an enemy enters
 * from and how it then moves; an enemy without a side (a scalper, a bulldog) takes only the move.
 */
export const fromRight = { from: 'right' } as const;
export const fromLeft = { from: 'left' } as const;
/** Rushing: the fast approach. */
export const rushFromRight = { from: 'right', behavior: SpawnBehavior.FastApproach } as const;
export const rushFromLeft = { from: 'left', behavior: SpawnBehavior.FastApproach } as const;
export const patrolFromRight = { from: 'right', behavior: SpawnBehavior.Patrol } as const;
export const patrolFromLeft = { from: 'left', behavior: SpawnBehavior.Patrol } as const;
export const slowFromRight = { from: 'right', behavior: SpawnBehavior.SlowApproach } as const;
export const slowFromLeft = { from: 'left', behavior: SpawnBehavior.SlowApproach } as const;
export const marginFromRight = { from: 'right', behavior: SpawnBehavior.MarginApproach } as const;
export const repeatedFromRight = {
  from: 'right',
  behavior: SpawnBehavior.RepeatedApproach,
} as const;
export const patrolling = { behavior: SpawnBehavior.Patrol } as const;
