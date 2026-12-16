import {
  type ActorSize,
  type Place,
  PLACES,
  SIZE_MEASURES,
  type Standing,
  standingOf,
} from '../entities/actor-size.js';
import type { Entity } from '../entities/pool.js';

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
