import { requiredNamed } from '../utils.js';
import { ActorSize, isSize } from '../actors/actor-size.js';
import type { ActorSpawner } from '../actors/spawner.js';
import { ActorKind } from '../actors/kinds.js';
import type { Slots } from '../actors/slots.js';
import type { PlayerSession } from '../player-state.js';
import type { StreetCamera } from './street-camera.js';
import type { Cast } from '../actors/cast.js';
import { type ActorSpawn, castEntry, type EnemyCast, type EntrySide } from '../actors/entry.js';
import { SpawnBehavior } from '../actors/action.js';
import type { ScrollGate, Street } from './street.js';

/** A method has already performed its work before its generator yields this scheduling signal. */
export enum StreetSignal {
  /** Carry on in the same update. */
  Continue,
  /** Carry on in the next update. */
  Pause,
  /** A step is blocked: try it again next update, and carry on once it succeeds. */
  Wait,
}

/** A street's script: what a wave reply (`Reply`) may answer. */
export type StreetSequence<Reply = void> = Generator<StreetSignal, void, Reply | undefined>;

type EncounterStatus = 'ready' | 'running' | 'waiting' | 'yielded' | 'finished' | 'cancelled';

export type EncounterScene = Pick<
  Encounter,
  | 'street'
  | 'spawn'
  | 'repeatThrough'
  | 'repeatWhileEnemiesRemain'
  | 'waitPast'
  | 'triggerEnemyTimeouts'
  | 'pauseScrolling'
  | 'waitForEnemies'
  | 'resumeScrolling'
  | 'arriveAt'
  | 'fightCheckpointGuard'
>;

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
  readonly camera: Pick<StreetCamera, 'hasPassedColumn'>;
  readonly slots: Pick<Slots, 'lowestFreeWithRoom' | 'hasAnyOf' | 'enemies' | 'items'>;
  readonly spawner: Pick<ActorSpawner, 'spawn'>;
  readonly session: Pick<PlayerSession, 'active'>;
  readonly spawns: Cast['spawns'];
}

/**
 * Owns encounter execution and is the host of the street's script: it runs the generator the street's
 * stretches make, a step at a time. Actor allocation, drawing and audio remain in the verified engine.
 * It is cancelled only between updates, by the stage director.
 */
export class Encounter {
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
  spawn(cast: EnemyCast, label: string, options: SpawnOptions = {}): StreetSignal {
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
   * The camera reaches a landmark: what is left of the previous wave leaves (only `leaving`, when
   * given), and the next wave may enter in the same update.
   */
  *arriveAt(landmark: number, leaving?: EnemyCast): StreetSequence<boolean> {
    yield this.waitPast(landmark);
    this.triggerEnemyTimeouts(leaving);
  }

  /**
   * A checkpoint fight: the street stops scrolling, one guard steps in, and the fight lasts until
   * every enemy of the guard's kind is beaten. The caller decides what happens just before (which
   * leftovers time out) and just after (when scrolling resumes; the engine earns the checkpoint).
   */
  *fightCheckpointGuard(
    guard: EnemyCast,
    labels: { guard: string; cleared: string },
  ): StreetSequence<boolean> {
    this.pauseScrolling();
    yield this.spawn(guard, labels.guard);
    yield this.waitForEnemies(guard, labels.cleared);
  }

  waitPast(landmark: number): StreetSignal {
    return this.absoluteProgressWait(this.street.columnAt(landmark));
  }

  pauseScrolling(): void {
    this.encounter.pauseScrolling();
  }

  /** Releases the scroll gate. */
  resumeScrolling(): void {
    this.encounter.resumeScrolling();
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

  repeatThrough(landmark: number): StreetSignal {
    return this.repeatUntilProgress(this.street.columnAt(landmark));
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
