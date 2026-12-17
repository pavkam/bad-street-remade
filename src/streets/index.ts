import type { ActionClass } from '../units/player/actions/index.js';
import type { SpawnBehavior } from '../units/action.js';
import type { EnemyCast, EntrySide } from './entry.js';
import type { PanoramaPicture } from './panorama.js';
import type { Street } from './street.js';
import type { StreetSignal } from './street-signal.js';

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
  readonly panorama?: PanoramaPicture;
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
  readonly panorama: PanoramaPicture;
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
