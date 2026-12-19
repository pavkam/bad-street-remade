import { validateInteger, validateObject } from '../utils.js';
import { OVERHEAD_HEIGHT, PLACES, standingRow, UnitWidth } from '../geometry.js';

/**
 * Two places share the floor and the space above it.
 * A unit's standing records its size and, for single-place sizes, its place.
 *
 * - an ordinary walker takes one place;
 * - a tall one takes one place and also fills the top row above it;
 * - a size that takes both places (the motorcyclist) takes the whole top row too, so nothing else fits beside it;
 * - a speech bubble takes no place but needs the top row of both, so it fits only beside ordinary
 *   walkers, and gives way to anything that needs the top row;
 * - a transformed unit's wide picture takes no place either and needs the top row of both, but
 *   does not give way;
 * - a prop (a thrown thing) and the player are drawn on their own: at most one of each.
 *
 * `findStanding` (playfield/placement.ts) checks both rows.
 * `tests/street-room-rule.test.mjs`
 * holds the rule as stated here against every set of holders a play can reach.
 */
export const UnitSize = {
  Ordinary: 'ordinary',
  Tall: 'tall',
  Wide: 'wide',
  Bubble: 'bubble',
  BothPlaces: 'both-places',
  Prop: 'prop',
  Player: 'player',
} as const;
export type UnitSize = (typeof UnitSize)[keyof typeof UnitSize];

/** One of the two places of the street: the first is tried first. */
export type Place = (typeof PLACES)[number];

/** What happens to a spawn that finds no room: the encounter drops it, or holds it back until there is room. Each size says why where it names its choice. */
export type WhenDenied = 'dropped' | 'waits';

interface SizeMeasures {
  /** The width of the picture in world units: half the street, the whole street, the player's or a prop's. */
  readonly width: number;
  /**
   * How far above the street row the picture's feet are, in world units: 0 for a unit standing on
   * the street, more for one that hangs in the air (the speech bubble). Undefined for the player and the
   * props, which stand on the floor row or where their unit puts them.
   */
  readonly hangsAbove: number | undefined;
  /** How many places a unit of this size takes. */
  readonly places: 0 | 1 | 2;
  /** Whether it needs the top row above its place, above both places, or not at all. */
  readonly topRow: 'none' | 'its place' | 'both places';
  readonly whenDenied: WhenDenied;
}

const ON_THE_STREET = 0;

export const SIZE_MEASURES: Readonly<Record<UnitSize, SizeMeasures>> = {
  [UnitSize.Ordinary]: {
    width: UnitWidth.onePlace,
    hangsAbove: ON_THE_STREET,
    places: 1,
    topRow: 'none',
    // A walker that arrives when both places are taken is not missed: the encounter goes on without it.
    whenDenied: 'dropped',
  },
  [UnitSize.Tall]: {
    width: UnitWidth.onePlace,
    hangsAbove: ON_THE_STREET,
    places: 1,
    topRow: 'its place',
    // A walker that arrives when both places are taken is not missed: the encounter goes on without it.
    whenDenied: 'dropped',
  },
  [UnitSize.Wide]: {
    width: UnitWidth.bothPlaces,
    hangsAbove: OVERHEAD_HEIGHT,
    places: 0,
    topRow: 'both places',
    // A transformed unit asks again when something leaves.
    whenDenied: 'waits',
  },
  [UnitSize.Bubble]: {
    width: UnitWidth.bothPlaces,
    hangsAbove: OVERHEAD_HEIGHT,
    places: 0,
    topRow: 'both places',
    // A bubble has no use without its speaker: the encounter holds it back until the top row is free.
    whenDenied: 'waits',
  },
  [UnitSize.BothPlaces]: {
    width: UnitWidth.bothPlaces,
    hangsAbove: ON_THE_STREET,
    places: PLACES.length,
    topRow: 'both places',
    // The encounter holds it back until the street has room for it.
    whenDenied: 'waits',
  },
  [UnitSize.Prop]: {
    width: UnitWidth.prop,
    hangsAbove: undefined,
    places: 0,
    topRow: 'none',
    // There is one prop at a time: the next waits for the one in the air.
    whenDenied: 'waits',
  },
  [UnitSize.Player]: {
    width: UnitWidth.player,
    hangsAbove: undefined,
    places: 0,
    topRow: 'none',
    // There is one player.
    whenDenied: 'waits',
  },
};

/** Only units occupying the floor or the top row count toward the shared limit. */
export function sharesPlaces(size: UnitSize): boolean {
  validateSize(size);

  const { places, topRow } = SIZE_MEASURES[size];

  return places > 0 || topRow !== 'none';
}

/** What a unit holds: its size and, for a size that takes one place, which place. */
export interface Standing {
  readonly size: UnitSize;
  readonly place: Place | undefined;
}

/** The requested size and the place to try first when restoring an earlier standing. */
export interface SizeRequest {
  readonly size: UnitSize;
  readonly prefer?: Place | undefined;
}

const STANDINGS = new Map<string, Standing>();

/** The standing of a size (and place): the same object each time, so standings compare with ===. */
export function standingOf(size: UnitSize, place?: Place): Standing {
  validateSize(size);

  if (place !== undefined) {
    validateInteger(place, 'place', 0, PLACES.length - 1);
  }

  const placed = SIZE_MEASURES[size].places === 1 ? (place ?? PLACES[0]) : undefined;
  const key = `${size}${String(placed ?? '')}`;
  let standing = STANDINGS.get(key);

  if (standing === undefined) {
    standing = Object.freeze({ size, place: placed });
    STANDINGS.set(key, standing);
  }

  return standing;
}

/** Whether a standing is of the size. */
export function isSize(standing: Standing | undefined, ...sizes: readonly UnitSize[]): boolean {
  return standing !== undefined && sizes.includes(standing.size);
}

/** Validate a size before looking up its dimensions and placement rules. */
export function validateSize(size: UnitSize): void {
  if (typeof size !== 'string') {
    throw new TypeError('size must be a string');
  }

  if (!Object.hasOwn(SIZE_MEASURES, size)) {
    throw new RangeError('Unknown unit size');
  }
}

/** World row at the feet of a unit with this standing. */
export function groundRowOf(standing: Standing): number {
  validateObject(standing, 'standing');
  validateSize(standing.size);

  return standingRow(SIZE_MEASURES[standing.size].hangsAbove);
}
