import { validateInteger, validateObject } from '../utils.js';
import type { UnitKind } from './kinds.js';
import { Facing } from './facing.js';
import { ENTER_FROM_LEFT_X, ENTER_FROM_RIGHT_X, type Side, validateWorldX } from '../geometry.js';

/**
 * Where a unit first stands, in world units along the street, and which way it faces. Authors
 * take it from ENTER_FROM_RIGHT, ENTER_FROM_LEFT or ENTER_AT_OWNER rather than write a number.
 */
export interface EntryPosition {
  readonly x: number;
  readonly facing: Facing;
}

/** What a preset spawns: the kind, its health, where it enters and how long it waits. */
export interface UnitSpawn {
  /** The unit kind (a UnitKind, or a kind registered beside the built-in ones). */
  readonly role: UnitKind;
  readonly health: number;
  readonly entry: EntryPosition;
  /** Time before the street sends an inactive unit away. Omit for units without a timer. */
  readonly timeoutMilliseconds?: number;
}

/** Validate authored entrances and any entry supplied directly to the playfield. */
export function validateEntry(spawn: UnitSpawn): void {
  validateObject(spawn, 'spawn');
  const { health, entry, timeoutMilliseconds } = spawn;

  validateInteger(health, 'health');
  validateObject(entry, 'entry');
  validateWorldX(entry.x, 'entry.x');
  validateInteger(entry.facing, 'entry.facing', Facing.Right, Facing.Left);

  if (timeoutMilliseconds !== undefined) {
    validateInteger(timeoutMilliseconds, 'timeoutMilliseconds', 1);
  }
}

/** Just past the street's right edge: the opponent walks in facing left. */
export const ENTER_FROM_RIGHT: EntryPosition = { x: ENTER_FROM_RIGHT_X, facing: Facing.Left };
/** Just past the street's left edge: the opponent walks in facing right. */
export const ENTER_FROM_LEFT: EntryPosition = { x: ENTER_FROM_LEFT_X, facing: Facing.Right };
/** Linked units start at zero before their owner positions them. */
export const ENTER_AT_OWNER: EntryPosition = { x: 0, facing: Facing.Right };
/** A unit that walks in facing left from somewhere inside the right edge band. */
export function enterFacingLeftAt(x: number): EntryPosition {
  validateWorldX(x, 'x');

  return { x, facing: Facing.Left };
}

/** A unit that appears facing right at a given place (the player's start). */
export function enterFacingRightAt(x: number): EntryPosition {
  validateWorldX(x, 'x');

  return { x, facing: Facing.Right };
}

/** The edge of the street an enemy walks in from. */
export type EntrySide = Side;

/**
 * How an enemy family can enter a street: one spawn per edge it uses. A family that enters from
 * one edge only lists that one; a family with two (the mafioso and the granny, whose original
 * entries differ in health and timeout as well as in side) lists both.
 */
export interface EnemyCast {
  readonly entries: Readonly<Partial<Record<EntrySide, UnitSpawn>>>;
}

/** The spawn of `cast` for an edge; the edge may be left out only when the family has one entry. */
export function castEntry(cast: EnemyCast, from?: EntrySide): UnitSpawn {
  const sides = Object.keys(cast.entries) as EntrySide[];
  const [onlySide] = sides;
  const side = from ?? (sides.length === 1 ? onlySide : undefined);
  const spawn = side === undefined ? undefined : cast.entries[side];

  if (spawn === undefined) {
    throw new RangeError(`The enemy cast has no entry ${from ?? '(unspecified)'}`);
  }

  return spawn;
}
