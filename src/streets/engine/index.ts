import { StreetColumnUnits, StreetHeight } from '../../geometry.js';
import type { Image } from '../../rendering/index.js';
import { SpawnBehavior } from '../../units/action.js';
import type { EnemyCast, EntrySide, UnitSpawn } from '../../units/entry.js';
import type { SpawnResult } from '../../units/index.js';
import type { ActionClass } from '../../units/player/actions/index.js';

/** Whether the street scrolls, waits for a fight or is held at its end. */
export type ScrollGate = 'scrolling' | 'encounter-paused' | 'background-held';

/**
 * The player's attacks on a street: what the attack button does with a direction held. Forward is the way
 * he faces. Down throws on every street, and a direction a street leaves out has no attack: he stands.
 */
export interface StreetAttacks {
  readonly up: ActionClass;
  readonly forward: ActionClass;
  readonly back?: ActionClass;
  readonly upForward?: ActionClass;
}

/**
 * A restart point of a street and the stretch of it that follows: what happens from here until the
 * next restart point. A stage that restarts at a checkpoint plays its stretch and every later one.
 */
export interface Checkpoint<Mark extends string = string> {
  /** Where along the street the first visible column lies, as a percent of its length; the opening is 0. */
  readonly at?: number;
  /**
   * The picture this restart point shows, where part of the street looks different from here on: a
   * picture under assets/graphics/panoramas of the street's size. Without one it shows the street's.
   */
  readonly panorama?: Image;
  /** Seconds taken off the street's time limit when a stage starts at this restart point. */
  readonly timePenaltySeconds?: number;
  /** Where the end gate holds the picture when it is not the street's end, as a percent of its length. */
  readonly gate?: number;
  readonly play: (scene: EncounterScene<Mark>) => StreetSequence<boolean>;
}

/** A named place along a street, as a percent of its length; scripts name it by its id. */
export interface StreetMark<Mark extends string = string> {
  readonly id: Mark;
  readonly percent: number;
}

/** A street as its author states it: the fields of `Street`. */
export interface StreetSpec<Mark extends string = string> {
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
  /** The attacks the player has here. */
  readonly attacks: StreetAttacks;
  /** The picture it draws (a file under assets/graphics/panoramas, imported); its width is the street's length. */
  readonly panorama: Image;
  /**
   * The places its script names (`arriveAt('karate-fight')`), each declared once: the ids a script may
   * use are these, so a mistyped one does not compile.
   */
  readonly marks?: readonly StreetMark<Mark>[];
  /** Its restart points in the order the player earns them; the first is the opening. */
  readonly checkpoints: readonly Checkpoint<Mark>[];
  /**
   * For a street that a player can enter with one restart point more than it lists (the number is
   * the player's, and can come from the street before): the stage then opens as the opening does,
   * with this penalty. A street without it refuses such an entry.
   */
  readonly unlistedRestartPoint?: { readonly timePenaltySeconds: number };
}

/** A street's script: what a wave reply (`Reply`) may answer, and what the step gives back (`Result`). */
export type StreetSequence<Reply = void, Result = void> = Generator<
  StreetSignal,
  Result,
  Reply | undefined
>;

/** An enemy a script spawned, which it can wait for: `defeated` waits until no enemy of its kind is left. */
export interface Spawned {
  readonly cast: EnemyCast;
  readonly label: string;
  readonly from?: EntrySide;
}

/**
 * The game supplies these operations to the encounter. Scripts see only EncounterScene.
 * The host owns the live units, camera and the player who earns each checkpoint.
 */
export interface EncounterHost {
  readonly spawns: Readonly<Record<string, UnitSpawn>>;
  enter(spawn: UnitSpawn, behavior?: SpawnBehavior): SpawnResult;
  hasAnyOf(spawn: UnitSpawn): boolean;
  triggerEnemyTimeouts(spawn?: UnitSpawn): void;
  hasPassedColumn(column: number): boolean;
  reachCheckpoint(index: number): void;
}

/** What a street's script may do: spawn, wait for places and enemies, repeat waves and hold a fight. */
export interface EncounterScene<Mark extends string = string> {
  readonly street: Street;
  /** Spawns `cast` (see `Encounter.spawn`); `yield*` gives back the enemy, for `defeated`. */
  spawn(cast: EnemyCast, label: string, options?: SpawnOptions): StreetSequence<boolean, Spawned>;
  /** Waits until no enemy of the spawned one's kind (and side) is left. */
  defeated(spawned: Spawned): StreetSignal;
  /**
   * A fight that holds the street: scrolling stops, `body` plays, and scrolling resumes when it
   * returns, so the code after the block runs with the street scrolling again.
   */
  focus(
    label: string,
    body: (focus: EncounterScene<Mark>) => StreetSequence<boolean>,
  ): StreetSequence<boolean>;
  arriveAt(mark: Mark, leaving?: EnemyCast): StreetSequence<boolean>;
  waitPast(mark: Mark): StreetSignal;
  repeatThrough(mark: Mark): StreetSignal;
  repeatWhileEnemiesRemain(cast: EnemyCast, label: string, which?: EnemyFilter): StreetSignal;
  waitForEnemies(cast: EnemyCast, label: string, which?: EnemyFilter): StreetSignal;
  triggerEnemyTimeouts(cast?: EnemyCast, which?: EnemyFilter): void;
}

/** Which enemies of a family: those that entered from one edge, or all of a one-entry family. */
export interface EnemyFilter {
  readonly from?: EntrySide;
}

export interface SpawnOptions extends EnemyFilter {
  readonly behavior?: SpawnBehavior;
}

/** A method has already performed its work before its generator yields this scheduling signal. */
export enum StreetSignal {
  /** Carry on in the same update. */
  Continue,
  /** Carry on in the next update. */
  Pause,
  /** A step is blocked: try it again next update, and carry on once it succeeds. */
  Wait,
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

/** Street time limits fit the three-digit stage clock. */
const LONGEST_TIME_LIMIT_SECONDS = 999;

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
  readonly panorama: Image;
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
    const { width, height } = this.panorama;

    return (width * StreetHeight) / height / StreetColumnUnits;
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
