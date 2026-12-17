import type { Session } from '../session/index.js';
import { SpawnBehavior } from '../units/action.js';
import type { Cast } from '../units/cast.js';
import { UnitKind } from '../units/kinds.js';
import { isSize, UnitSize } from '../units/unit-size.js';
import { requiredNamed } from '../utils.js';
import type { Camera } from './camera.js';
import { EncounterState } from './encounter-state.js';
import { castEntry, type EnemyCast, type EntrySide, type UnitSpawn } from './entry.js';
import type {
  EncounterScene,
  EnemyFilter,
  Spawned,
  SpawnOptions,
  StreetSequence,
} from './index.js';
import type { Playfield } from './playfield/playfield.js';
import type { Slots } from './playfield/slots.js';
import type { Street } from './street.js';
import { StreetSignal } from './street-signal.js';

type EncounterStatus = 'ready' | 'running' | 'waiting' | 'yielded' | 'finished' | 'cancelled';

/** What an encounter reads of the game: the camera, the playfield it sends its units into, the player and the spawns. */
export interface EncounterContext {
  readonly camera: Pick<Camera, 'hasPassedColumn'>;
  readonly playfield: Pick<Playfield, 'enter'> & {
    readonly slots: Pick<Slots, 'hasAnyOf' | 'enemies'>;
  };
  readonly session: Pick<Session, 'active'>;
  readonly spawns: Cast['spawns'];
}

/**
 * Owns encounter execution and is the host of the street's script: it runs the generator the street's
 * stretches make, a step at a time. Unit allocation, drawing and audio remain in the verified engine.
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
  private spawnOf(cast: EnemyCast, label: string, from?: EntrySide): UnitSpawn {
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

    for (const slot of this.game.playfield.slots.enemies()) {
      if (isSize(slot.standing, UnitSize.Prop)) {
        continue;
      }

      if (requested === undefined || slot.spawn === requested) {
        slot.timeout.passed = true;
      }
    }
  }

  private spawnPlayer(): StreetSignal {
    const player = requiredNamed(this.game.spawns, UnitKind.Player);

    // The first player spawn consumes this update even when allocation accepts without creating.
    return this.retry(() =>
      this.game.playfield.enter(player) === 'retry' ? StreetSignal.Wait : StreetSignal.Pause,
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
      const result = this.game.playfield.enter(spawn, command);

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
      const waiting = this.game.playfield.slots.hasAnyOf(spawn);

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

    const repeat = this.game.playfield.slots.hasAnyOf(spawn);

    return this.repeatWave(repeat);
  }

  private repeatWave(repeat: boolean): StreetSignal {
    this.encounter.unavailableSpawn = repeat ? 'skip' : 'retry';
    this.respond(repeat);

    // Keep the branch result until the next update without running the next wave early.
    return repeat ? StreetSignal.Pause : StreetSignal.Continue;
  }
}
