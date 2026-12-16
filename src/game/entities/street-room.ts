import type { Entity } from './pool.js';

/**
 * The street has room for two. Every actor has a size, and an actor with a size that uses the room
 * stands in one of its two places (the first or the second) for as long as it exists:
 *
 * - an ordinary walker takes one place;
 * - a tall one takes one place and also fills the top row above it;
 * - a size that takes both places (the motorcyclist) takes the whole top row too, so nothing else fits beside it;
 * - a speech bubble takes no place but needs the top row of both, so it fits only beside ordinary
 *   walkers, and gives way to anything that needs the top row;
 * - a transformed actor's wide picture takes no place either and needs the top row of both, but
 *   does not give way;
 * - a prop (a thrown thing) and the player are drawn on their own: at most one of each.
 *
 * `StreetRoom` answers whether there is room for a size and where. The original kept this in a
 * buffer of sprite tiles, two halves each with an upper and a lower part; `tests/street-room-rule.test.mjs`
 * holds the rule as stated here against every set of holders a play can reach, and
 * `tests/adapters/recorded/recorded-variants.mjs` names the recorded numbers.
 */
export const ActorSize = {
  Ordinary: 'ordinary',
  Tall: 'tall',
  Wide: 'wide',
  Bubble: 'bubble',
  BothPlaces: 'both-places',
  Prop: 'prop',
  Player: 'player',
} as const;
export type ActorSize = (typeof ActorSize)[keyof typeof ActorSize];

/** One of the two places of the street: the first is tried first. */
export type Place = 0 | 1;
export const PLACES: readonly Place[] = [0, 1];

/** What happens to a spawn that finds no room: the encounter drops it, or holds it back until there is room. Each size says why where it names its choice. */
export type WhenDenied = 'dropped' | 'waits';

interface SizeMeasures {
  /** The width of the picture in world units: half the street, the whole street, the player's or a prop's. */
  readonly width: number;
  /**
   * How far above the street line the picture's feet are, in world units: 0 for an actor standing on
   * the street, more for one that hangs in the air (the speech bubble). Undefined for the player and the
   * props, which stand on the floor line or where their actor puts them.
   */
  readonly hangsAbove: number | undefined;
  /** Whether the size uses the room of the street (the player and the props are drawn on their own). */
  readonly usesRoom: boolean;
  /** How many places an actor of this size takes. */
  readonly places: 0 | 1 | 2;
  /** Whether it needs the top row above its place, above both places, or not at all. */
  readonly topRow: 'none' | 'its place' | 'both places';
  readonly whenDenied: WhenDenied;
}

/** The width of the picture of an actor that takes one place, in world units. */
const ONE_PLACE_WIDTH = 48;
/** The width of the picture of an actor that takes both places, in world units. */
const BOTH_PLACES_WIDTH = 96;
const PLAYER_WIDTH = 72;
const PROP_WIDTH = 24;
const ON_THE_STREET = 0;
const SPEECH_BUBBLE_HANGS_ABOVE = 84;

export const SIZE_MEASURES: Readonly<Record<ActorSize, SizeMeasures>> = {
  [ActorSize.Ordinary]: {
    width: ONE_PLACE_WIDTH,
    hangsAbove: ON_THE_STREET,
    usesRoom: true,
    places: 1,
    topRow: 'none',
    // A walker that arrives when both places are taken is not missed: the encounter goes on without it.
    whenDenied: 'dropped',
  },
  [ActorSize.Tall]: {
    width: ONE_PLACE_WIDTH,
    hangsAbove: ON_THE_STREET,
    usesRoom: true,
    places: 1,
    topRow: 'its place',
    // A walker that arrives when both places are taken is not missed: the encounter goes on without it.
    whenDenied: 'dropped',
  },
  [ActorSize.Wide]: {
    width: BOTH_PLACES_WIDTH,
    hangsAbove: SPEECH_BUBBLE_HANGS_ABOVE,
    usesRoom: true,
    places: 0,
    topRow: 'both places',
    // A transformed actor asks again when something leaves.
    whenDenied: 'waits',
  },
  [ActorSize.Bubble]: {
    width: BOTH_PLACES_WIDTH,
    hangsAbove: SPEECH_BUBBLE_HANGS_ABOVE,
    usesRoom: true,
    places: 0,
    topRow: 'both places',
    // A bubble has no use without its speaker: the encounter holds it back until the top row is free.
    whenDenied: 'waits',
  },
  [ActorSize.BothPlaces]: {
    width: BOTH_PLACES_WIDTH,
    hangsAbove: ON_THE_STREET,
    usesRoom: true,
    places: 2,
    topRow: 'both places',
    // The encounter holds it back until the street has room for it.
    whenDenied: 'waits',
  },
  [ActorSize.Prop]: {
    width: PROP_WIDTH,
    hangsAbove: undefined,
    usesRoom: false,
    places: 0,
    topRow: 'none',
    // There is one prop at a time: the next waits for the one in the air.
    whenDenied: 'waits',
  },
  [ActorSize.Player]: {
    width: PLAYER_WIDTH,
    hangsAbove: undefined,
    usesRoom: false,
    places: 0,
    topRow: 'none',
    // There is one player.
    whenDenied: 'waits',
  },
};

/** What an actor holds: its size and, for a size that takes one place, which place. */
export interface Standing {
  readonly size: ActorSize;
  readonly place: Place | undefined;
}

const STANDINGS = new Map<string, Standing>();

/** The standing of a size (and place): the same object each time, so standings compare with ===. */
export function standingOf(size: ActorSize, place?: Place): Standing {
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
export function isSize(standing: Standing | undefined, ...sizes: readonly ActorSize[]): boolean {
  return standing !== undefined && sizes.includes(standing.size);
}

/** A request for room: a size, and the place to try first (the first place unless an actor goes back to its own). */
export interface RoomRequest {
  readonly size: ActorSize;
  readonly prefer?: Place | undefined;
}

/** Who stands where: all the room needs of an entity. */
export interface Holder {
  readonly standing: Standing | undefined;
}

/** The answer: where the request would stand, or undefined with the holders in the way. */
export interface RoomAnswer<Held extends Holder> {
  readonly standing: Standing | undefined;
  readonly blockers: Held[];
}

/** Whether a speech bubble gives way before this size is placed: the size needs the top row. */
export function bubbleGivesWayTo(size: ActorSize): boolean {
  const { usesRoom, topRow } = SIZE_MEASURES[size];

  return usesRoom && topRow !== 'none';
}

/**
 * What an actor of a size covers of the street: the floor of the places it takes and the top row
 * above them. Two actors are in each other's way when they cover the same floor or the same top row.
 */
interface Covered {
  readonly floor: readonly Place[];
  readonly top: readonly Place[];
}

function coveredBy(size: ActorSize, place: Place | undefined): Covered {
  const { places, topRow } = SIZE_MEASURES[size];

  return {
    floor: places === 2 ? PLACES : places === 1 && place !== undefined ? [place] : [],
    top:
      topRow === 'both places'
        ? PLACES
        : topRow === 'its place' && place !== undefined
          ? [place]
          : [],
  };
}

function inTheWay(first: Covered, second: Covered): boolean {
  return (
    first.floor.some((place) => second.floor.includes(place)) ||
    first.top.some((place) => second.top.includes(place))
  );
}

/**
 * Answers whether the street has room for a size and where. It reads who holds what from the holders'
 * standings.
 */
export class StreetRoom<Held extends Holder = Entity> {
  constructor(private readonly holders: () => readonly Held[]) {}

  /**
   * Where a request would stand beside the holders now, or who is in the way. A size that takes one
   * place tries the place asked for first, then the other. A holder named `replacing` is not in the way
   * of its own new standing. A speech bubble has already given way (`bubbleGivesWayTo`) when the
   * answer is asked for.
   */
  ask({ size, prefer = 0 }: RoomRequest, replacing?: Held): RoomAnswer<Held> {
    const others = this.holders().filter(
      (holder) => holder !== replacing && holder.standing !== undefined,
    );
    const measures = SIZE_MEASURES[size];
    const attempts: (Place | undefined)[] =
      measures.places === 1 ? [prefer, prefer === 0 ? 1 : 0] : [undefined];
    const blockers: Held[] = [];

    for (const place of attempts) {
      const wanted = coveredBy(size, place);
      const inWay = others.filter(({ standing }) =>
        measures.usesRoom
          ? standing !== undefined &&
            SIZE_MEASURES[standing.size].usesRoom &&
            inTheWay(wanted, coveredBy(standing.size, standing.place))
          : standing?.size === size,
      );

      if (inWay.length === 0) {
        return { standing: standingOf(size, place), blockers: [] };
      }

      blockers.push(...inWay.filter((holder) => !blockers.includes(holder)));
    }

    return { standing: undefined, blockers };
  }
}

/**
 * The tile cells of the sprite pool whose owner anything reads, and which of them a standing holds.
 * The glyph 255 edge mask shows the tiles of cells 0 to 3 and 10 to 13, and cell 0's owner places the
 * prop's anchor. The renderer keeps one owner record for each of them, in this order.
 */
export const EDGE_MASK_ARTWORK_CELLS = [0, 1, 2, 3, 10, 11, 12, 13] as const;

/** The cells a standing's picture covers among `EDGE_MASK_ARTWORK_CELLS`: those of the top row above its places. */
export function maskCellsOf({ size, place }: Standing): readonly number[] {
  switch (size) {
    case ActorSize.Prop:
      return [0];
    case ActorSize.Player:
      return [1, 2, 3];
    default:
      return coveredBy(size, place).top.flatMap((above) => (above === 0 ? [10, 11] : [12, 13]));
  }
}

/** The position of a cell's owner record, or undefined when nothing reads that cell. */
export function ownerRecordSlot(cell: number): number | undefined {
  const slot = (EDGE_MASK_ARTWORK_CELLS as readonly number[]).indexOf(cell);

  return slot < 0 ? undefined : slot;
}
