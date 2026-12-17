/**
 * The street has room for two. Every unit has a size, and a unit with a size that uses the room
 * stands in one of its two places (the first or the second) for as long as it exists:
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
 * `StreetRoom` (streets/playfield/room.ts) answers whether there is room for a size and where. The original kept this in a
 * buffer of sprite tiles, two halves each with an upper and a lower part; `tests/street-room-rule.test.mjs`
 * holds the rule as stated here against every set of holders a play can reach, and
 * `tests/adapters/recorded/recorded-variants.mjs` names the recorded numbers.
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
export type Place = 0 | 1;
export const PLACES: readonly Place[] = [0, 1];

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
  /** Whether the size uses the room of the street (the player and the props are drawn on their own). */
  readonly usesRoom: boolean;
  /** How many places a unit of this size takes. */
  readonly places: 0 | 1 | 2;
  /** Whether it needs the top row above its place, above both places, or not at all. */
  readonly topRow: 'none' | 'its place' | 'both places';
  readonly whenDenied: WhenDenied;
}

/** The width of the picture of a unit that takes one place, in world units. */
const ONE_PLACE_WIDTH = 48;
/** The width of the picture of a unit that takes both places, in world units. */
const BOTH_PLACES_WIDTH = 96;
const PLAYER_WIDTH = 72;
const PROP_WIDTH = 24;
const ON_THE_STREET = 0;
const SPEECH_BUBBLE_HANGS_ABOVE = 84;

export const SIZE_MEASURES: Readonly<Record<UnitSize, SizeMeasures>> = {
  [UnitSize.Ordinary]: {
    width: ONE_PLACE_WIDTH,
    hangsAbove: ON_THE_STREET,
    usesRoom: true,
    places: 1,
    topRow: 'none',
    // A walker that arrives when both places are taken is not missed: the encounter goes on without it.
    whenDenied: 'dropped',
  },
  [UnitSize.Tall]: {
    width: ONE_PLACE_WIDTH,
    hangsAbove: ON_THE_STREET,
    usesRoom: true,
    places: 1,
    topRow: 'its place',
    // A walker that arrives when both places are taken is not missed: the encounter goes on without it.
    whenDenied: 'dropped',
  },
  [UnitSize.Wide]: {
    width: BOTH_PLACES_WIDTH,
    hangsAbove: SPEECH_BUBBLE_HANGS_ABOVE,
    usesRoom: true,
    places: 0,
    topRow: 'both places',
    // A transformed unit asks again when something leaves.
    whenDenied: 'waits',
  },
  [UnitSize.Bubble]: {
    width: BOTH_PLACES_WIDTH,
    hangsAbove: SPEECH_BUBBLE_HANGS_ABOVE,
    usesRoom: true,
    places: 0,
    topRow: 'both places',
    // A bubble has no use without its speaker: the encounter holds it back until the top row is free.
    whenDenied: 'waits',
  },
  [UnitSize.BothPlaces]: {
    width: BOTH_PLACES_WIDTH,
    hangsAbove: ON_THE_STREET,
    usesRoom: true,
    places: 2,
    topRow: 'both places',
    // The encounter holds it back until the street has room for it.
    whenDenied: 'waits',
  },
  [UnitSize.Prop]: {
    width: PROP_WIDTH,
    hangsAbove: undefined,
    usesRoom: false,
    places: 0,
    topRow: 'none',
    // There is one prop at a time: the next waits for the one in the air.
    whenDenied: 'waits',
  },
  [UnitSize.Player]: {
    width: PLAYER_WIDTH,
    hangsAbove: undefined,
    usesRoom: false,
    places: 0,
    topRow: 'none',
    // There is one player.
    whenDenied: 'waits',
  },
};

/** What a unit holds: its size and, for a size that takes one place, which place. */
export interface Standing {
  readonly size: UnitSize;
  readonly place: Place | undefined;
}

/** A request for room: a size, and the place to try first (the first place unless a unit goes back to its own). */
export interface RoomRequest {
  readonly size: UnitSize;
  readonly prefer?: Place | undefined;
}

const STANDINGS = new Map<string, Standing>();

/** The standing of a size (and place): the same object each time, so standings compare with ===. */
export function standingOf(size: UnitSize, place?: Place): Standing {
  const placed = SIZE_MEASURES[size].places === 1 ? (place ?? 0) : undefined;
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
