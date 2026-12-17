import { CLOCK_DIGITS } from '../hud/layout.js';
import { requiredNamed } from '../utils.js';
import { ActorSize, isSize } from '../actors/actor-size.js';
import type { ActorSpawner } from '../actors/spawner.js';
import { ActorKind } from '../actors/kinds.js';
import type { Slots } from '../actors/slots.js';
import type { SlotMotion } from '../actors/motion.js';
import type { Session } from '../session/index.js';
import type { Camera } from '../rendering/camera.js';
import type { Cast } from '../actors/cast.js';
import { type ActorSpawn, castEntry, type EnemyCast, type EntrySide } from '../actors/entry.js';
import { SpawnBehavior } from '../actors/action.js';
import type { PanoramaPicture, StreetScenery } from '../rendering/panorama.js';
import { Screen } from '../rendering/screen.js';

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
  /** The strikes the player has here. */
  readonly strikes: StreetStrikes;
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

/** The longest time limit the clock panel can show: all its digit cells at nine. */
const LONGEST_TIME_LIMIT_SECONDS = 10 ** CLOCK_DIGITS - 1;

/**
 * A street: everything about a level in one value. Its picture, its parameters (time limit, enemy
 * reach, momentum, strikes), its progression (`nextId`) and its script, the restart points that each
 * hold what happens from there to the next. The constructor throws a RangeError for a street whose
 * time limit the clock cannot count, the panel cannot show, or a restart point's penalty uses up.
 */
export class Street<const Mark extends string = string> {
  readonly id: number;
  readonly nextId: number;
  readonly timeLimitSeconds: number;
  readonly enemyReach: number;
  readonly fastMomentum?: boolean;
  readonly strikes: StreetStrikes;
  readonly panorama: PanoramaPicture;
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
    this.strikes = spec.strikes;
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

  /** The length of the street in world columns: its picture's width over a column's. What marks are percents of. */
  get columns(): number {
    return this.panorama.width / Screen.toScreen(Screen.STREET_COLUMN_UNITS);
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

/** A method has already performed its work before its generator yields this scheduling signal. */
export enum StreetSignal {
  /** Carry on in the same update. */
  Continue,
  /** Carry on in the next update. */
  Pause,
  /** A step is blocked: try it again next update, and carry on once it succeeds. */
  Wait,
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

type EncounterStatus = 'ready' | 'running' | 'waiting' | 'yielded' | 'finished' | 'cancelled';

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
interface EnemyFilter {
  readonly from?: EntrySide;
}

interface SpawnOptions extends EnemyFilter {
  readonly behavior?: SpawnBehavior;
}

export class EncounterState {
  unavailableSpawn: 'retry' | 'skip' = 'retry';
  finished = false;
  private gate: ScrollGate = 'scrolling';

  /** Whether the street scrolls, waits for a fight or is held at its end. */
  get scrollGate(): ScrollGate {
    return this.gate;
  }

  /** A fight holds the street still until it is fought. */
  pauseScrolling(): void {
    this.gate = 'encounter-paused';
  }

  /** The street scrolls again. */
  resumeScrolling(): void {
    this.gate = 'scrolling';
  }

  /** The camera has reached the street's last column: the background stays. */
  holdAtEnd(): void {
    this.gate = 'background-held';
  }

  /** What this state is now, kept after its encounter. */
  copy(): EncounterState {
    return Object.assign(new EncounterState(), this);
  }
}

/** What an encounter reads of the game: the camera, the actors' pool and assets, the player and the spawn presets. */
export interface EncounterContext {
  readonly camera: Pick<Camera, 'hasPassedColumn'>;
  readonly slots: Pick<Slots, 'lowestFreeWithRoom' | 'hasAnyOf' | 'enemies' | 'items'>;
  readonly spawner: Pick<ActorSpawner, 'spawn'>;
  readonly session: Pick<Session, 'active'>;
  readonly spawns: Cast['spawns'];
}

/**
 * Owns encounter execution and is the host of the street's script: it runs the generator the street's
 * stretches make, a step at a time. Actor allocation, drawing and audio remain in the verified engine.
 * It is cancelled only between updates, by the stage director.
 */
export class Encounter implements EncounterScene {
  readonly encounter: EncounterState;
  private sequence: StreetSequence<boolean> | undefined;
  /** The blocked step, tried again before the script goes on. */
  private pendingWork: (() => StreetSignal) | undefined;
  /** What a wave reply (`respond`) answers to the next step of the script. */
  private reply: boolean | undefined;
  private statusValue: EncounterStatus = 'ready';

  /** Plays `street` from its restart point number `firstCheckpoint`. */
  constructor(
    protected readonly game: EncounterContext,
    readonly street: Street,
    private readonly firstCheckpoint: number,
  ) {
    this.encounter = new EncounterState();
  }

  get status(): EncounterStatus {
    return this.statusValue;
  }

  /** The street's stretches from the restart point on, after the player has entered. */
  private *execute(): StreetSequence<boolean> {
    yield this.spawnPlayer();

    const stretches = this.street.checkpoints.slice(this.firstCheckpoint);

    for (const [index, stretch] of stretches.entries()) {
      yield* stretch.play(this);

      // A stretch that ends has earned the restart point that begins the next; the last earns none.
      // The number is counted from the stretch the stage opened on, which is not the player's own
      // number when that named a restart point the street does not list (see `restartAt`).
      if (index < stretches.length - 1) {
        this.game.session.active.checkpoint = this.firstCheckpoint + index + 1;
      }
    }
  }

  advance(): void {
    if (this.encounter.finished) {
      return;
    }

    this.encounter.finished = this.tick();
  }

  /** Answers the next step of the script, which a wave repeat reads (`yield` returns it). */
  private respond(value: boolean): void {
    this.reply = value;
  }

  /** Attempt immediately; only a blocked operation is retained for the following update. */
  private retry(operation: () => StreetSignal): StreetSignal {
    const signal = operation();

    this.pendingWork = signal === StreetSignal.Wait ? operation : undefined;

    return signal;
  }

  /** Runs the script to its next pause; true once it has finished or been cancelled. */
  tick(): boolean {
    if (this.statusValue === 'finished' || this.statusValue === 'cancelled') {
      return true;
    }

    this.sequence ??= this.execute();
    this.statusValue = 'running';

    if (this.pendingWork) {
      const signal = this.pendingWork();

      if (signal === StreetSignal.Wait) {
        this.statusValue = 'waiting';

        return false;
      }

      this.pendingWork = undefined;

      if (signal === StreetSignal.Pause) {
        this.statusValue = 'yielded';

        return false;
      }
    }

    for (;;) {
      const reply = this.reply;

      this.reply = undefined;
      const next = this.sequence.next(reply);

      if (next.done) {
        this.statusValue = 'finished';

        return true;
      }

      if (next.value === StreetSignal.Continue) {
        continue;
      }

      this.suspend(next.value);

      return false;
    }
  }

  private suspend(signal: StreetSignal): void {
    if (signal === StreetSignal.Wait && !this.pendingWork) {
      throw new Error('A blocked script must supply its own retry operation');
    }

    this.statusValue = signal === StreetSignal.Wait ? 'waiting' : 'yielded';
  }

  /** Stops the script, running the clean-up of the step it is at; it never runs again. */
  cancel(): void {
    if (this.statusValue === 'cancelled' || this.statusValue === 'finished') {
      return;
    }

    this.statusValue = 'cancelled';
    this.pendingWork = undefined;
    this.sequence?.return();
  }

  /** The spawn `cast` enters by; the street's `label` names it in the error. */
  private spawnOf(cast: EnemyCast, label: string, from?: EntrySide): ActorSpawn {
    const spawn = castEntry(cast, from);

    if (!Object.values(this.game.spawns).includes(spawn)) {
      throw new RangeError(
        `Street ${String(this.street.id)} names "${label}", a cast the game does not have`,
      );
    }

    return spawn;
  }

  /** The original street's timeout request excludes the player and the transient body variant. */
  triggerEnemyTimeouts(cast?: EnemyCast, which: EnemyFilter = {}): void {
    const requested = cast && this.spawnOf(cast, 'a timeout', which.from);

    for (const slot of this.game.slots.enemies()) {
      if (isSize(slot.standing, ActorSize.Prop)) {
        continue;
      }

      if (requested === undefined || slot.spawn === requested) {
        slot.timeout.passed = true;
      }
    }
  }

  private spawnPlayer(): StreetSignal {
    const player = requiredNamed(this.game.spawns, ActorKind.Player);

    return this.retry(() => {
      const free = this.game.slots.lowestFreeWithRoom();

      if (free === undefined) {
        return StreetSignal.Wait;
      }

      const initialized = this.game.spawner.spawn(free, player);

      if (initialized === 'retry') {
        return StreetSignal.Wait;
      }

      // The first player spawn consumes this update even when allocation accepts without creating.
      return StreetSignal.Pause;
    });
  }

  /**
   * Spawns `cast` where it enters (`from` names the edge when the family has two), as `behavior`. The
   * label names the spawn for whoever reads the street, in the error for a cast the game does not have
   * and in the artwork check; play otherwise ignores it.
   */
  *spawn(
    cast: EnemyCast,
    label: string,
    options: SpawnOptions = {},
  ): StreetSequence<boolean, Spawned> {
    yield this.spawnStep(cast, label, options);

    return options.from === undefined ? { cast, label } : { cast, label, from: options.from };
  }

  defeated(spawned: Spawned): StreetSignal {
    return this.waitForEnemies(
      spawned.cast,
      spawned.label,
      spawned.from === undefined ? {} : { from: spawned.from },
    );
  }

  *focus(
    _label: string,
    body: (focus: EncounterScene) => StreetSequence<boolean>,
  ): StreetSequence<boolean> {
    this.encounter.pauseScrolling();
    yield* body(this);
    this.encounter.resumeScrolling();
  }

  private spawnStep(cast: EnemyCast, label: string, options: SpawnOptions): StreetSignal {
    const spawn = this.spawnOf(cast, label, options.from);
    const command = options.behavior ?? SpawnBehavior.Default;

    return this.retry(() => {
      const free = this.game.slots.lowestFreeWithRoom();
      let accepted = false;

      if (free !== undefined) {
        const initialized = this.game.spawner.spawn(free, spawn, command);

        accepted = initialized !== 'retry';

        if (accepted && free.role === ActorKind.Player) {
          return StreetSignal.Pause;
        }
      }

      if (!accepted && this.encounter.unavailableSpawn === 'retry') {
        return StreetSignal.Wait;
      }

      return StreetSignal.Continue;
    });
  }

  /**
   * The camera reaches a place: what is left of the previous wave leaves (only `leaving`, when
   * given), and the next wave may enter in the same update.
   */
  *arriveAt(place: string | number, leaving?: EnemyCast): StreetSequence<boolean> {
    yield this.waitPast(place);
    this.triggerEnemyTimeouts(leaving);
  }

  /** Waits until the camera has passed a place: a mark's id, or a percent of the street. */
  waitPast(place: string | number): StreetSignal {
    return this.absoluteProgressWait(this.street.columnAt(this.street.percentOf(place)));
  }

  private absoluteProgressWait(column: number): StreetSignal {
    // This is the world-column counter, including the original 40-column background prefill.
    return this.retry(() =>
      this.game.camera.hasPassedColumn(column) ? StreetSignal.Continue : StreetSignal.Wait,
    );
  }

  waitForEnemies(cast: EnemyCast, label: string, which: EnemyFilter = {}): StreetSignal {
    const spawn = this.spawnOf(cast, label, which.from);

    return this.retry(() => {
      const waiting = this.game.slots.hasAnyOf(spawn);

      this.encounter.unavailableSpawn = waiting ? 'skip' : 'retry';

      return waiting ? StreetSignal.Wait : StreetSignal.Continue;
    });
  }

  repeatThrough(place: string | number): StreetSignal {
    return this.repeatUntilProgress(this.street.columnAt(this.street.percentOf(place)));
  }

  private repeatUntilProgress(column: number): StreetSignal {
    const repeat = !this.game.camera.hasPassedColumn(column);

    return this.repeatWave(repeat);
  }

  repeatWhileEnemiesRemain(cast: EnemyCast, label: string, which: EnemyFilter = {}): StreetSignal {
    const spawn = this.spawnOf(cast, label, which.from);

    const repeat = this.game.slots.hasAnyOf(spawn);

    return this.repeatWave(repeat);
  }

  private repeatWave(repeat: boolean): StreetSignal {
    this.encounter.unavailableSpawn = repeat ? 'skip' : 'retry';
    this.respond(repeat);

    // Keep the branch result until the next update without running the next wave early.
    return repeat ? StreetSignal.Pause : StreetSignal.Continue;
  }
}

/** What the stage director needs of the game: the enemies' timeouts, the streets, what an encounter reads, and the camera, the actors' motion and the scenery. */
interface StageDirectorContext {
  readonly slots: Pick<Slots, 'advanceTimeouts'>;
  readonly streets: readonly Street[];
  readonly encounters: EncounterContext;
  readonly session: Pick<Session, 'active'>;
  readonly camera: Pick<Camera, 'advance' | 'worldColumn'>;
  readonly motion: Pick<SlotMotion, 'scrollActorsLeft' | 'update'>;
  readonly scenery: Pick<StreetScenery, 'enter' | 'followCamera'>;
  readonly screen: Pick<Screen, 'picture'>;
}

/**
 * Runs the stage the active player is on: assembles the street's encounter and exposes its state, enters
 * the street's picture at the checkpoint, holds the end gate and moves the camera and the actors on.
 */
export class StageDirector {
  private running: Encounter | null = null;
  private dormantEncounter = new EncounterState();
  private endColumn: number | undefined;

  constructor(private readonly game: StageDirectorContext) {}

  get encounter(): EncounterState {
    return this.running?.encounter ?? this.dormantEncounter;
  }

  /** Preserve the last visible encounter values until the next encounter starts. */
  reset(): void {
    this.dormantEncounter = this.encounter.copy();
    this.running?.cancel();
    this.running = null;
  }

  /** Whether the street has sent its last wave and holds the scroll at its end. */
  get heldAtEnd(): boolean {
    return this.encounter.scrollGate === 'background-held' && this.encounter.finished;
  }

  /** Starts the street and checkpoint the active player is on. */
  startActiveStreet(): void {
    const { streetId, checkpoint } = this.game.session.active;

    if (!this.startEncounter(streetId, checkpoint)) {
      throw new RangeError(
        `Unsupported stage ${String(streetId)} checkpoint ${String(checkpoint)}`,
      );
    }
  }

  startEncounter(streetId: number, checkpoint: number): boolean {
    this.reset();
    const street = this.game.streets.find((candidate) => candidate.id === streetId);

    // A street the game does not list, or a restart point it does not have, is no stage.
    const restart = street?.restartAt(checkpoint);

    if (!street || !restart) {
      this.running = null;

      return false;
    }

    this.running = new Encounter(this.game.encounters, street, restart.index);

    return true;
  }

  advanceEncounters(): void {
    this.game.slots.advanceTimeouts();

    if (!this.running) {
      throw new Error('No encounter has been started');
    }

    this.running.advance();
  }

  /** Enter the street at the active checkpoint; the column its first visible column is. */
  enterStreet(street: Street): number {
    const { streetId, checkpoint } = this.game.session.active;
    const restart = street.restartAt(checkpoint);

    if (!restart) {
      throw new RangeError(`Street ${String(streetId)} has no restart point ${String(checkpoint)}`);
    }

    const { opens } = restart;
    const firstColumn = street.columnAt(opens.at ?? 0);

    this.endColumn = street.columnAt(opens.gate ?? 100);
    this.game.scenery.enter(
      opens.panorama ?? street.panorama,
      firstColumn,
      this.game.screen.picture,
    );

    return firstColumn;
  }

  /** The end gate: once the camera reaches the street's last column the background is held. */
  holdAtStreetEnd(): void {
    if (this.endColumn === undefined) {
      throw new Error('Street progress checked before entry');
    }

    if (this.game.camera.worldColumn >= this.endColumn) {
      this.encounter.holdAtEnd();
    }
  }

  /**
   * One frame's update, before the picture is drawn: the camera moves on, then the actors. It also runs
   * on frames that show no street (a card, the menu).
   */
  update(): void {
    this.advanceCamera();
    this.game.motion.update();
    this.game.scenery.followCamera();
  }

  /** The camera follows as far as the encounter lets it; what it scrolls by carries the actors left. */
  advanceCamera(): void {
    const distance = this.game.camera.advance(this.encounter.scrollGate);

    if (distance > 0) {
      this.game.motion.scrollActorsLeft(distance);
    }
  }
}
