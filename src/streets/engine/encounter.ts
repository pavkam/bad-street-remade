import { SpawnBehavior } from '../../units/action.js';
import { castEntry, type EnemyCast, type EntrySide, type UnitSpawn } from '../../units/entry.js';
import { UnitKind } from '../../units/kinds.js';
import { requiredNamed } from '../../utils.js';
import { EncounterState } from './encounter-state.js';
import {
  type EncounterHost,
  type EncounterScene,
  type EnemyFilter,
  type Spawned,
  type SpawnOptions,
  type Street,
  type StreetSequence,
  StreetSignal,
} from './index.js';

type EncounterStatus = 'ready' | 'running' | 'waiting' | 'yielded' | 'finished' | 'cancelled';

/**
 * Runs checkpoint scripts in order. The host answers requests for entries, progress and enemies.
 * The stage director can cancel a suspended script between updates.
 */
export class Encounter implements EncounterScene {
  readonly encounter: EncounterState;
  private sequence: StreetSequence<boolean> | undefined;
  /** The blocked step, tried again before the script goes on. */
  private pendingWork: (() => StreetSignal) | undefined;
  /** A wave repeat keeps its reply until the next generator step. */
  private reply: boolean | undefined;
  private statusValue: EncounterStatus = 'ready';

  /** Plays `street` from its restart point number `firstCheckpoint`. */
  constructor(
    private readonly host: EncounterHost,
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
        this.host.reachCheckpoint(this.firstCheckpoint + index + 1);
      }
    }
  }

  advance(): void {
    if (this.encounter.finished) {
      return;
    }

    this.encounter.finished = this.tick();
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
  private spawnOf(cast: EnemyCast, label: string, from?: EntrySide): UnitSpawn {
    const spawn = castEntry(cast, from);

    if (!Object.values(this.host.spawns).includes(spawn)) {
      throw new RangeError(
        `Street ${String(this.street.id)} names "${label}", a cast the game does not have`,
      );
    }

    return spawn;
  }

  /** Resolve the requested entry before the playfield chooses the units to send away. */
  triggerEnemyTimeouts(cast?: EnemyCast, which: EnemyFilter = {}): void {
    const requested = cast && this.spawnOf(cast, 'a timeout', which.from);

    this.host.triggerEnemyTimeouts(requested);
  }

  private spawnPlayer(): StreetSignal {
    const player = requiredNamed(this.host.spawns, UnitKind.Player);

    // The first player spawn consumes this update even when allocation accepts without creating.
    return this.retry(() =>
      this.host.enter(player) === 'retry' ? StreetSignal.Wait : StreetSignal.Pause,
    );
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
      const result = this.host.enter(spawn, command);

      if (result === 'spawned' && spawn.role === UnitKind.Player) {
        return StreetSignal.Pause;
      }

      return result === 'retry' && this.encounter.unavailableSpawn === 'retry'
        ? StreetSignal.Wait
        : StreetSignal.Continue;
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
    const column = this.street.columnAt(this.street.percentOf(place));

    // This is the world-column counter, including the 40-column background prefill.
    return this.retry(() =>
      this.host.hasPassedColumn(column) ? StreetSignal.Continue : StreetSignal.Wait,
    );
  }

  waitForEnemies(cast: EnemyCast, label: string, which: EnemyFilter = {}): StreetSignal {
    const spawn = this.spawnOf(cast, label, which.from);

    return this.retry(() => {
      const waiting = this.host.hasAnyOf(spawn);

      this.encounter.unavailableSpawn = waiting ? 'skip' : 'retry';

      return waiting ? StreetSignal.Wait : StreetSignal.Continue;
    });
  }

  repeatThrough(place: string | number): StreetSignal {
    const column = this.street.columnAt(this.street.percentOf(place));

    return this.repeatWave(!this.host.hasPassedColumn(column));
  }

  repeatWhileEnemiesRemain(cast: EnemyCast, label: string, which: EnemyFilter = {}): StreetSignal {
    const spawn = this.spawnOf(cast, label, which.from);

    return this.repeatWave(this.host.hasAnyOf(spawn));
  }

  private repeatWave(repeat: boolean): StreetSignal {
    this.encounter.unavailableSpawn = repeat ? 'skip' : 'retry';
    this.reply = repeat;

    // Keep the branch result until the next update without running the next wave early.
    return repeat ? StreetSignal.Pause : StreetSignal.Continue;
  }
}
