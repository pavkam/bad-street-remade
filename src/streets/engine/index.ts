import {
  validateArray,
  validateBoolean,
  validateInteger,
  validateNumber,
  validateObject,
} from '../../utils.js';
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
  /** Attack with up held. */
  readonly up: ActionClass;
  /** Attack in the direction the player faces. */
  readonly forward: ActionClass;
  /** Attack behind the player. Omit to stand still on this input. */
  readonly back?: ActionClass;
  /** Attack with up and forward held together. */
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
  /** Run this stretch until the next checkpoint or the end of the street. */
  readonly play: (scene: EncounterScene<Mark>) => StreetSequence<boolean>;
}

/** A named place along a street, as a percent of its length; scripts name it by its id. */
export interface StreetMark<Mark extends string = string> {
  /** Name used by the checkpoint scripts. */
  readonly id: Mark;
  /** Distance from the start as a percentage of the panorama width. */
  readonly percent: number;
}

/** A street as its author states it: the fields of `Street`. */
export interface StreetSpec<Mark extends string = string> {
  /** Whole seconds on the clock at the opening, from 1 to 999. */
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
  readonly unlistedRestartPoint?: {
    /** Penalty for replaying the opening from a carried checkpoint. */
    readonly timePenaltySeconds: number;
  };
}

/** A street's script: what a wave reply (`Reply`) may answer, and what the step gives back (`Result`). */
export type StreetSequence<Reply = void, Result = void> = Generator<
  StreetSignal,
  Result,
  Reply | undefined
>;

/** An enemy a script spawned, which it can wait for: `defeated` waits until no enemy of its kind is left. */
export interface Spawned {
  /** The family whose entrance was requested. */
  readonly cast: EnemyCast;
  /** Script label used in diagnostics and artwork checks. */
  readonly label: string;
  /** Entrance edge for a family that can arrive from either side. */
  readonly from?: EntrySide;
}

/**
 * The game supplies these operations to the encounter. Scripts see only EncounterScene.
 * The host owns the live units, camera and the player who earns each checkpoint.
 */
export interface EncounterHost {
  /** Available spawn presets keyed by their registered names. */
  readonly spawns: Readonly<Record<string, UnitSpawn>>;
  /** Try to admit a unit and report whether it entered, was dropped or must wait. */
  enter(spawn: UnitSpawn, behavior?: SpawnBehavior): SpawnResult;
  /** Whether any active enemy uses this exact spawn preset. */
  hasAnyOf(spawn: UnitSpawn): boolean;
  /** Tell the matching enemies to leave, or all enemies if no preset is given. */
  triggerEnemyTimeouts(spawn?: UnitSpawn): void;
  /** Whether the camera has advanced beyond this world column. */
  hasPassedColumn(column: number): boolean;
  /** Save the next restart point for the active player. */
  reachCheckpoint(index: number): void;
}

/** What a street's script may do: spawn, wait for places and enemies, repeat waves and hold a fight. */
export interface EncounterScene<Mark extends string = string> {
  /** The definition being played, shared across restarts. */
  readonly street: Street;
  /** Yield the entrance request and return a handle for `defeated`. */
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
  /** Wait for the mark, then send the previous wave away in the same update. */
  arriveAt(mark: Mark, leaving?: EnemyCast): StreetSequence<boolean>;
  /** Wait for the camera to pass a named mark. */
  waitPast(mark: Mark): StreetSignal;
  /** Repeat a wave until the camera has passed the mark. */
  repeatThrough(mark: Mark): StreetSignal;
  /** Repeat a wave while at least one matching enemy remains. */
  repeatWhileEnemiesRemain(cast: EnemyCast, label: string, which?: EnemyFilter): StreetSignal;
  /** Block the script until the matching enemies have left. */
  waitForEnemies(cast: EnemyCast, label: string, which?: EnemyFilter): StreetSignal;
  /** Ask matching enemies to leave. Omitting the cast selects the entire wave. */
  triggerEnemyTimeouts(cast?: EnemyCast, which?: EnemyFilter): void;
}

/** Which enemies of a family: those that entered from one edge, or all of a one-entry family. */
export interface EnemyFilter {
  /** Entrance edge for a family that can arrive from either side. */
  readonly from?: EntrySide;
}

export interface SpawnOptions extends EnemyFilter {
  /** Override the normal action on arrival. */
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
/** Use the right entrance and the enemy's default action. */
export const fromRight = { from: 'right' } as const;
/** Use the left entrance and the enemy's default action. */
export const fromLeft = { from: 'left' } as const;
/** Enter from the right with the fast approach. */
export const rushFromRight = { from: 'right', behavior: SpawnBehavior.FastApproach } as const;
/** Enter from the left with the fast approach. */
export const rushFromLeft = { from: 'left', behavior: SpawnBehavior.FastApproach } as const;
/** Start a patrol from the right. */
export const patrolFromRight = { from: 'right', behavior: SpawnBehavior.Patrol } as const;
/** Start a patrol from the left. */
export const patrolFromLeft = { from: 'left', behavior: SpawnBehavior.Patrol } as const;
/** Approach slowly from the right. */
export const slowFromRight = { from: 'right', behavior: SpawnBehavior.SlowApproach } as const;
/** Approach slowly from the left. */
export const slowFromLeft = { from: 'left', behavior: SpawnBehavior.SlowApproach } as const;
/** Start the margin approach at the right entrance. */
export const marginFromRight = { from: 'right', behavior: SpawnBehavior.MarginApproach } as const;
/** Use the repeated approach from the right. */
export const repeatedFromRight = {
  from: 'right',
  behavior: SpawnBehavior.RepeatedApproach,
} as const;
/** Start a patrol using the only entrance of a single-entry family. */
export const patrolling = { behavior: SpawnBehavior.Patrol } as const;

/** The definition plus the geometry and restart rules derived from its artwork and checkpoints. */
export interface Street<Mark extends string = string> extends StreetSpec<Mark> {
  /** All named places in script order. Empty on a street with no landmarks. */
  readonly marks: readonly StreetMark<Mark>[];
  /** Length of the panorama in world columns. */
  readonly columns: number;
  /** Round an authored percentage to the nearest world column. */
  columnAt(percent: number): number;
  /** Resolve a named mark or an explicit percentage. */
  percentOf(place: Mark | number): number;
  /** Seconds remaining after the restart penalty. */
  secondsFrom(checkpoint: number): number;
  /** Select the checkpoint to play, or return undefined for an unsupported restart. */
  restartAt(checkpoint: number):
    | {
        /** First checkpoint script to execute. */
        index: number;
        /** Entry panorama and gate for the selected checkpoint. */
        opens: Checkpoint<Mark>;
        /** Seconds deducted from the opening time limit. */
        timePenaltySeconds: number;
      }
    | undefined;
}

/** Runtime values that stay visible to the game between encounters. */
export interface EncounterState {
  /** Repeating waves can skip an entry when there is no room. */
  unavailableSpawn: 'retry' | 'skip';
  /** True when the last checkpoint script has returned. */
  finished: boolean;
  /** Whether the camera can move, is waiting for a wave, or reached the end. */
  scrollGate: ScrollGate;
}

/** Execution of a single street from a particular checkpoint. */
export interface Encounter {
  /** Shared definition. All mutable progress belongs to this run. */
  readonly street: Street;
  /** Index of the first checkpoint script, including the fallback to the opening. */
  readonly firstCheckpoint: number;
  /** Scroll and wave state read by the stage director. */
  readonly state: EncounterState;
  /** A blocked step waits for a retry. A yielded step resumes on the next update. */
  readonly status: 'ready' | 'running' | 'waiting' | 'yielded' | 'finished' | 'cancelled';
  /** Run up to the next pause and publish completion to the stage director. */
  advance(): void;
  /** Run one script update and report whether execution has stopped. */
  tick(): boolean;
  /** Close the generator once and discard any retry. */
  cancel(): void;
}

/** Build a reusable street. Its position and successor belong to the game that plays it. */
export function street<const Mark extends string = string>(spec: StreetSpec<Mark>): Street<Mark> {
  validateObject(spec, 'spec');
  const { checkpoints, marks = [], panorama, timeLimitSeconds, unlistedRestartPoint } = spec;

  validateInteger(timeLimitSeconds, 'timeLimitSeconds', 1, LONGEST_TIME_LIMIT_SECONDS);
  validateInteger(spec.enemyReach, 'spec.enemyReach');

  if (spec.fastMomentum !== undefined) {
    validateBoolean(spec.fastMomentum, 'spec.fastMomentum');
  }

  validateObject(spec.attacks, 'spec.attacks');
  validateObject(panorama, 'panorama');
  validateInteger(panorama.width, 'panorama.width', 1);
  validateInteger(panorama.height, 'panorama.height', 1);
  validateArray(checkpoints, 'checkpoints');
  validateArray(marks, 'marks');

  if (checkpoints.length === 0) {
    throw new RangeError('A street needs an opening checkpoint');
  }

  const names = new Set<string>();

  for (const mark of marks) {
    validateObject(mark, 'mark');

    if (typeof mark.id !== 'string' || !mark.id || names.has(mark.id)) {
      throw new TypeError('mark.id must be a unique, nonempty string');
    }

    names.add(mark.id);
    validatePercent(mark.percent, 'mark.percent');
  }

  for (const checkpoint of checkpoints) {
    validateObject(checkpoint, 'checkpoint');

    if (typeof checkpoint.play !== 'function') {
      throw new TypeError('checkpoint.play must be a function');
    }

    if (checkpoint.at !== undefined) {
      validatePercent(checkpoint.at, 'checkpoint.at');
    }

    if (checkpoint.gate !== undefined) {
      validatePercent(checkpoint.gate, 'checkpoint.gate');
    }

    validatePenalty(checkpoint.timePenaltySeconds ?? 0, timeLimitSeconds);
  }

  if (unlistedRestartPoint !== undefined) {
    validateObject(unlistedRestartPoint, 'unlistedRestartPoint');
    validatePenalty(unlistedRestartPoint.timePenaltySeconds, timeLimitSeconds);
  }

  const columns = (panorama.width * StreetHeight) / panorama.height / StreetColumnUnits;

  function restartAt(checkpoint: number): ReturnType<Street<Mark>['restartAt']> {
    const listed = checkpoints[checkpoint];

    if (listed) {
      return {
        index: checkpoint,
        opens: listed,
        timePenaltySeconds: listed.timePenaltySeconds ?? 0,
      };
    }

    // A restart carried from the previous street may pay a penalty but replay the opening.
    const opening = checkpoints[0];

    if (opening && unlistedRestartPoint && checkpoint === checkpoints.length) {
      return {
        index: 0,
        opens: opening,
        timePenaltySeconds: unlistedRestartPoint.timePenaltySeconds,
      };
    }

    return undefined;
  }

  return {
    ...spec,
    marks,
    columns,
    restartAt,
    columnAt(percent) {
      validateNumber(percent, 'percent');

      return Math.round((columns * percent) / 100);
    },
    secondsFrom(checkpoint) {
      const restart = restartAt(checkpoint);

      if (!restart) {
        throw new RangeError(`Street has no restart point ${String(checkpoint)}`);
      }

      return timeLimitSeconds - restart.timePenaltySeconds;
    },
    percentOf(place) {
      if (typeof place === 'number') {
        return place;
      }

      const mark = marks.find(({ id }) => id === place);

      if (!mark) {
        throw new RangeError(`Street has no mark "${place}"`);
      }

      return mark.percent;
    },
  };
}

/** The stage clock has three digits. */
const LONGEST_TIME_LIMIT_SECONDS = 999;

function validatePercent(value: number, name: string): void {
  validateNumber(value, name);

  if (value < 0 || value > 100) {
    throw new RangeError(`${name} must be between 0 and 100`);
  }
}

function validatePenalty(seconds: number, limit: number): void {
  validateInteger(seconds, 'timePenaltySeconds');

  if (seconds >= limit) {
    throw new RangeError(
      `A penalty of ${String(seconds)} leaves nothing of its ${String(limit)} seconds`,
    );
  }
}
