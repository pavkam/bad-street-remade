import { SpawnBehavior } from '../units/action.js';
import { castEntry, type EnemyCast, type EntrySide, type UnitSpawn } from '../units/entry.js';
import { UnitKind } from '../units/kinds.js';
import { requiredNamed, validateInteger, validateObject } from '../utils.js';
import {
  type EncounterScene,
  type Street,
  type StreetSequence,
  StreetSignal,
} from '../streets/engine/index.js';
import type { SpawnResult } from './index.js';

/** Whether the street scrolls, waits for a fight or is held at its end. */
export type ScrollGate = 'scrolling' | 'encounter-paused' | 'background-held';

/**
 * The playfield supplies these operations to the encounter. Scripts see only EncounterScene.
 * The host owns the live units, camera and the player who earns each checkpoint.
 */
interface EncounterHost {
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
  /** Scroll and wave state read by the playfield. */
  readonly state: EncounterState;
  /** A blocked step waits for a retry. A yielded step resumes on the next update. */
  readonly status: 'ready' | 'running' | 'waiting' | 'yielded' | 'finished' | 'cancelled';
  /** Run up to the next pause and publish completion to the playfield. */
  advance(): void;
  /** Run one script update and report whether execution has stopped. */
  tick(): boolean;
  /** Close the generator once and discard any retry. */
  cancel(): void;
}

/** The game can keep showing the previous gate after the script has stopped. */
function encounterState(): EncounterState {
  return { unavailableSpawn: 'retry', finished: false, scrollGate: 'scrolling' };
}

/** Run a fresh sequence of checkpoint scripts without modifying the street definition. */
export function encounter(host: EncounterHost, street: Street, firstCheckpoint: number): Encounter {
  validateObject(host, 'host');
  validateObject(street, 'street');
  validateInteger(firstCheckpoint, 'firstCheckpoint', 0, street.checkpoints.length - 1);

  const state = encounterState();
  let status: Encounter['status'] = 'ready';
  let sequence: StreetSequence<boolean> | undefined;
  let pendingWork: (() => StreetSignal) | undefined;
  let reply: boolean | undefined;

  const run: Encounter = {
    street,
    firstCheckpoint,
    state,
    get status() {
      return status;
    },
    advance() {
      if (!state.finished) {
        state.finished = run.tick();
      }
    },
    tick() {
      if (status === 'finished' || status === 'cancelled') {
        return true;
      }

      sequence ??= execute();
      status = 'running';

      // Retry the blocked operation before asking the generator for another effect.
      if (pendingWork) {
        const signal = retry(pendingWork);

        if (signal !== StreetSignal.Continue) {
          return suspend(signal);
        }
      }

      for (;;) {
        const answer = reply;

        reply = undefined;
        const next = sequence.next(answer);

        if (next.done) {
          status = 'finished';

          return true;
        }

        if (next.value !== StreetSignal.Continue) {
          return suspend(next.value);
        }
      }
    },
    cancel() {
      if (status !== 'finished' && status !== 'cancelled') {
        status = 'cancelled';
        pendingWork = undefined;
        sequence?.return();
      }
    },
  };

  const scene: EncounterScene = {
    street,
    *spawn(cast, label, options = {}) {
      const spawn = spawnOf(cast, label, options.from);
      const command = options.behavior ?? SpawnBehavior.Default;

      yield retry(() => {
        const result = host.enter(spawn, command);

        if (result === 'spawned' && spawn.role === UnitKind.Player) {
          return StreetSignal.Pause;
        }

        return result === 'retry' && state.unavailableSpawn === 'retry'
          ? StreetSignal.Wait
          : StreetSignal.Continue;
      });

      return options.from === undefined ? { cast, label } : { cast, label, from: options.from };
    },
    defeated(spawned) {
      return scene.waitForEnemies(spawned.cast, spawned.label, spawned);
    },
    *focus(_label, body) {
      state.scrollGate = 'encounter-paused';
      yield* body(scene);
      state.scrollGate = 'scrolling';
    },
    *arriveAt(mark, leaving) {
      yield scene.waitPast(mark);
      scene.triggerEnemyTimeouts(leaving);
    },
    waitPast(mark) {
      const column = street.columnAt(street.percentOf(mark));

      return retry(() =>
        host.hasPassedColumn(column) ? StreetSignal.Continue : StreetSignal.Wait,
      );
    },
    waitForEnemies(cast, label, which = {}) {
      const spawn = spawnOf(cast, label, which.from);

      return retry(() => {
        const waiting = host.hasAnyOf(spawn);

        state.unavailableSpawn = waiting ? 'skip' : 'retry';

        return waiting ? StreetSignal.Wait : StreetSignal.Continue;
      });
    },
    repeatThrough(mark) {
      const column = street.columnAt(street.percentOf(mark));

      return repeatWave(!host.hasPassedColumn(column));
    },
    repeatWhileEnemiesRemain(cast, label, which = {}) {
      return repeatWave(host.hasAnyOf(spawnOf(cast, label, which.from)));
    },
    triggerEnemyTimeouts(cast, which = {}) {
      host.triggerEnemyTimeouts(cast && spawnOf(cast, 'a timeout', which.from));
    },
  };

  return run;

  function* execute(): StreetSequence<boolean> {
    const player = requiredNamed(host.spawns, UnitKind.Player);

    // Even a dropped player entry consumes the first update.
    yield retry(() => (host.enter(player) === 'retry' ? StreetSignal.Wait : StreetSignal.Pause));

    const stretches = street.checkpoints.slice(firstCheckpoint);

    for (const [index, stretch] of stretches.entries()) {
      yield* stretch.play(scene);

      // A fallback restart begins at the opening. Count earned checkpoints from there.
      if (index < stretches.length - 1) {
        host.reachCheckpoint(firstCheckpoint + index + 1);
      }
    }
  }

  function retry(operation: () => StreetSignal): StreetSignal {
    const signal = operation();

    pendingWork = signal === StreetSignal.Wait ? operation : undefined;

    return signal;
  }

  function suspend(signal: StreetSignal): false {
    if (signal === StreetSignal.Wait && !pendingWork) {
      throw new Error('A blocked script must supply its own retry operation');
    }

    status = signal === StreetSignal.Wait ? 'waiting' : 'yielded';

    return false;
  }

  function spawnOf(cast: EnemyCast, label: string, from?: EntrySide): UnitSpawn {
    const spawn = castEntry(cast, from);

    if (!Object.values(host.spawns).includes(spawn)) {
      throw new RangeError(`Street names "${label}", a cast the game does not have`);
    }

    return spawn;
  }

  function repeatWave(repeat: boolean): StreetSignal {
    state.unavailableSpawn = repeat ? 'skip' : 'retry';
    // Keep the decision across the pause so the next wave starts on the next update.
    reply = repeat;

    return repeat ? StreetSignal.Pause : StreetSignal.Continue;
  }
}
