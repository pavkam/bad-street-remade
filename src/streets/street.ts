import { CLOCK_DIGITS } from '../hud/index.js';
import { STREET_COLUMN_UNITS } from './camera.js';
import type { Checkpoint, StreetAttacks, StreetMark, StreetSpec } from './index.js';
import type { NamedImage } from '../rendering/index.js';
import { panoramaUnits } from './panorama.js';

/** The longest time limit the clock panel can show: all its digit cells at nine. */
const LONGEST_TIME_LIMIT_SECONDS = 10 ** CLOCK_DIGITS - 1;

/**
 * A street: everything about a level in one value. Its picture, its parameters (time limit, enemy
 * reach, momentum, the player's attacks), its progression (`nextId`) and its script, the restart points that each
 * hold what happens from there to the next. The constructor throws a RangeError for a street whose
 * time limit the clock cannot count, the panel cannot show, or a restart point's penalty uses up.
 */
export class Street<const Mark extends string = string> {
  readonly id: number;
  readonly nextId: number;
  readonly timeLimitSeconds: number;
  readonly enemyReach: number;
  readonly fastMomentum?: boolean;
  readonly attacks: StreetAttacks;
  readonly panorama: NamedImage;
  readonly checkpoints: readonly Checkpoint<Mark>[];
  readonly marks: readonly StreetMark<Mark>[];
  readonly unlistedRestartPoint?: { readonly timePenaltySeconds: number };

  constructor(spec: StreetSpec<Mark>) {
    const { id, timeLimitSeconds } = spec;

    if (
      !Number.isInteger(timeLimitSeconds) ||
      timeLimitSeconds < 1 ||
      timeLimitSeconds > LONGEST_TIME_LIMIT_SECONDS
    ) {
      throw new RangeError(
        `Street ${String(id)} has a time limit of ${String(timeLimitSeconds)} seconds; the clock counts whole seconds from 1 to ${String(LONGEST_TIME_LIMIT_SECONDS)}`,
      );
    }

    for (const { timePenaltySeconds = 0 } of [
      ...spec.checkpoints,
      spec.unlistedRestartPoint ?? {},
    ]) {
      if (timePenaltySeconds >= timeLimitSeconds) {
        throw new RangeError(
          `Street ${String(id)} takes ${String(timePenaltySeconds)} seconds off at a restart point, which leaves nothing of its ${String(timeLimitSeconds)}`,
        );
      }
    }

    this.id = id;
    this.nextId = spec.nextId;
    this.timeLimitSeconds = timeLimitSeconds;
    this.enemyReach = spec.enemyReach;
    this.attacks = spec.attacks;
    this.panorama = spec.panorama;
    this.checkpoints = spec.checkpoints;
    this.marks = spec.marks ?? [];

    // Left unset, not undefined, so that a street copied field by field stays the same street.
    if (spec.fastMomentum !== undefined) {
      this.fastMomentum = spec.fastMomentum;
    }

    if (spec.unlistedRestartPoint !== undefined) {
      this.unlistedRestartPoint = spec.unlistedRestartPoint;
    }
  }

  /** The length of the street in world columns: its picture's over a column's. What marks are percents of. */
  get columns(): number {
    return panoramaUnits(this.panorama) / STREET_COLUMN_UNITS;
  }

  /**
   * The world column of a place along the street, given as a percentage of its length (0 is where
   * the street starts, 100 its end gate). Percentages carry two decimals, so rounding to the nearest
   * column reproduces every authored column: the error of a two-decimal percentage is at most 0.005%
   * of a street, about a hundredth of a column.
   */
  columnAt(percent: number): number {
    return Math.round((this.columns * percent) / 100);
  }

  /** The seconds a stage has from restart point `checkpoint`: the time limit less the point's penalty. */
  secondsFrom(checkpoint: number): number {
    const restartPoint = this.restartAt(checkpoint);

    if (restartPoint === undefined) {
      throw new RangeError(`Street ${String(this.id)} has no restart point ${String(checkpoint)}`);
    }

    // The constructor refuses a street whose penalties leave nothing of its limit.
    return this.timeLimitSeconds - restartPoint.timePenaltySeconds;
  }

  /** The percent along the street of a place: a mark's id, or a percent itself. */
  percentOf(place: Mark | number): number {
    if (typeof place === 'number') {
      return place;
    }

    const mark = this.marks.find(({ id }) => id === place);

    if (!mark) {
      throw new RangeError(`Street ${String(this.id)} has no mark "${place}"`);
    }

    return mark.percent;
  }

  /** How a stage of this street starts for a player at restart point `checkpoint`; undefined if it cannot. */
  restartAt(
    checkpoint: number,
  ): { index: number; opens: Checkpoint; timePenaltySeconds: number } | undefined {
    const listed = this.checkpoints[checkpoint];

    if (listed) {
      return {
        index: checkpoint,
        opens: listed,
        timePenaltySeconds: listed.timePenaltySeconds ?? 0,
      };
    }

    const opening = this.checkpoints[0];
    const unlisted = this.unlistedRestartPoint;

    if (!opening || !unlisted || checkpoint !== this.checkpoints.length) {
      return undefined;
    }

    return { index: 0, opens: opening, timePenaltySeconds: unlisted.timePenaltySeconds };
  }
}

/** The street with this id among `streets`. Progression is each street's `nextId`. */
export function streetById(streets: readonly Street[], id: number): Street {
  const found = streets.find((candidate) => candidate.id === id);

  if (!found) {
    throw new RangeError(`Unknown street ${String(id)}`);
  }

  return found;
}
