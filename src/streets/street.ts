import type { ScriptSequence } from '../scripting.js';
import { hudLayout } from '../hud/hud.js';
import type { EncounterScene } from './encounter.js';
import lengths from './compiled-street-lengths.js';

export type ScrollGate = 'scrolling' | 'encounter-paused' | 'background-held';

/** The strikes of a stage: the attack and the forward-plus-attack of a family of the player's moves. */
export type StrikeFamily = 'combination' | 'repeated' | 'rising' | 'heldLinked' | 'jumpKick';

/** What the player's attack buttons do on a street. */
export interface StreetStrikes {
  readonly family: StrikeFamily;
  /** Whether the street lets the player sweep (the attack button with left held). */
  readonly sweep: boolean;
}

/**
 * A restart point of a street and the stretch of it that follows: what happens from here until the
 * next restart point. A stage that restarts at a checkpoint plays its stretch and every later one.
 */
export interface Checkpoint {
  /** Where along the street the first visible column lies, as a percent of its length; the opening is 0. */
  readonly at?: number;
  /**
   * The picture this restart point shows, where part of the street looks different from here on: a
   * picture under assets/graphics/panoramas of the street's size. Without one it shows the street's.
   */
  readonly panorama?: string;
  /** Seconds taken off the street's time limit when a stage starts at this restart point. */
  readonly timePenaltySeconds?: number;
  /** Where the end gate holds the picture when it is not the street's end, as a percent of its length. */
  readonly gate?: number;
  readonly play: (scene: EncounterScene) => ScriptSequence<boolean>;
}

/** A street as its author states it: the fields of `Street`. */
export interface StreetSpec {
  readonly id: number;
  readonly nextId: number;
  readonly timeLimitSeconds: number;
  /** How close the player must be, before the margin, for an enemy of this street to act on it, in world units. */
  readonly enemyReach: number;
  /**
   * Whether the player's jump momentum decays faster on this street (`GameParameters.jump.momentumDecay`:
   * 3 an update instead of 2), so a running jump carries less far. It does not touch enemies.
   */
  readonly fastMomentum?: boolean;
  /** The strikes the player has here. */
  readonly strikes: StreetStrikes;
  /** The picture it draws (its name under assets/graphics/panoramas); its width is the street's length. */
  readonly panorama: string;
  /** Its restart points in the order the player earns them; the first is the opening. */
  readonly checkpoints: readonly Checkpoint[];
  /**
   * For a street that a player can enter with one restart point more than it lists (the number is
   * the player's, and can come from the street before): the stage then opens as the opening does,
   * with this penalty. A street without it refuses such an entry.
   */
  readonly unlistedRestartPoint?: { readonly timePenaltySeconds: number };
}

/** The longest time limit the clock panel can show: all its digit cells at nine. */
const LONGEST_TIME_LIMIT_SECONDS = 10 ** hudLayout.timer.digits - 1;

/**
 * A street: everything about a level in one value. Its picture, its parameters (time limit, enemy
 * reach, momentum, strikes), its progression (`nextId`) and its script, the restart points that each
 * hold what happens from there to the next. The constructor throws a RangeError for a street whose
 * time limit the clock cannot count, the panel cannot show, or a restart point's penalty uses up.
 */
export class Street {
  readonly id: number;
  readonly nextId: number;
  readonly timeLimitSeconds: number;
  readonly enemyReach: number;
  readonly fastMomentum?: boolean;
  readonly strikes: StreetStrikes;
  readonly panorama: string;
  readonly checkpoints: readonly Checkpoint[];
  readonly unlistedRestartPoint?: { readonly timePenaltySeconds: number };

  constructor(spec: StreetSpec) {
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
    this.strikes = spec.strikes;
    this.panorama = spec.panorama;
    this.checkpoints = spec.checkpoints;

    // Left unset, not undefined, so that a street copied field by field stays the same street.
    if (spec.fastMomentum !== undefined) {
      this.fastMomentum = spec.fastMomentum;
    }

    if (spec.unlistedRestartPoint !== undefined) {
      this.unlistedRestartPoint = spec.unlistedRestartPoint;
    }
  }

  /** The length of the street picture named `name` in world columns: what landmarks are percents of. */
  static panoramaLength(name: string): number {
    const length = lengths[name];

    if (length === undefined) {
      throw new RangeError(`No panorama '${name}'`);
    }

    return length;
  }

  /**
   * The world column of a place along the street, given as a percentage of its length (0 is where
   * the street starts, 100 its end gate). Percentages carry two decimals, so rounding to the nearest
   * column reproduces every authored column: the error of a two-decimal percentage is at most 0.005%
   * of a street, about a hundredth of a column.
   */
  columnAt(percent: number): number {
    return Math.round((Street.panoramaLength(this.panorama) * percent) / 100);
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
