import { ActorSize, isSize } from '../entities/street-room.js';
import type { ActorSpawner } from '../actors/spawner.js';
import { EntityKind } from '../entities/kinds.js';
import type { EntityPool } from '../entities/pool.js';
import type { PlayerSession } from '../session/players.js';
import type { StreetCamera } from '../world/street-camera.js';
import type { GameComponents } from '../components.js';
import { castEntry, type EnemyCast, type EntrySide } from '../entities/entry.js';
import { SpawnPreset } from '../entities/spawn-presets.js';
import { SpawnBehavior } from '../actors/action.js';
import { Script, type ScriptSequence, ScriptSignal } from '../scripting.js';
import lengths from './compiled-street-lengths.js';
import type { ScrollGate, Street } from './street.js';

/** The length of the street picture named `name` in world columns: what landmarks are percents of. */
export function panoramaLength(name: string): number {
  const length = lengths[name];

  if (length === undefined) {
    throw new RangeError(`No panorama '${name}'`);
  }

  return length;
}

/**
 * The world column of a place along a street, given as a percentage of its length (0 is where the
 * street starts, 100 its end gate). Percentages carry two decimals, so rounding to the nearest column
 * reproduces every authored column: the error of a two-decimal percentage is at most 0.005% of a
 * street, about a hundredth of a column.
 */
export function columnAt(street: Street, percent: number): number {
  return Math.round((panoramaLength(street.panorama) * percent) / 100);
}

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
  readonly entities: Pick<
    EntityPool,
    'lowestFreeEntityWithRoom' | 'countActiveEntitiesAndPresetMatches' | 'enemies' | 'items'
  >;
  readonly spawner: Pick<ActorSpawner, 'spawn'>;
  readonly session: Pick<PlayerSession, 'active'>;
  readonly spawns: GameComponents['spawns'];
}

/** Owns encounter execution. Actor allocation, drawing and audio remain in the verified engine. */
export class Encounter extends Script<boolean> {
  readonly encounter: EncounterState;

  /** Plays `street` from its restart point number `firstCheckpoint`. */
  constructor(
    protected readonly game: EncounterContext,
    readonly street: Street,
    private readonly firstCheckpoint: number,
  ) {
    super();
    this.encounter = new EncounterState();
  }

  /** The street's stretches from the restart point on, after the player has entered. */
  protected override *execute(): ScriptSequence<boolean> {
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

    this.encounter.finished = this.tick().finished;
  }

  /** The name of the preset of the spawn that `cast` enters by; the street's `label` names it in the error. */
  private presetOf(cast: EnemyCast, label: string, from?: EntrySide): string {
    const spawn = castEntry(cast, from);
    const preset = Object.keys(this.game.spawns).find((name) => this.game.spawns[name] === spawn);

    if (preset === undefined) {
      throw new RangeError(
        `Street ${String(this.street.id)} names "${label}", a cast the game does not have`,
      );
    }

    return preset;
  }

  /** The original street's timeout request excludes the player and the transient body variant. */
  triggerEnemyTimeouts(cast?: EnemyCast, which: EnemyFilter = {}): void {
    const requestedPreset: string | undefined =
      cast && this.presetOf(cast, 'a timeout', which.from);

    for (const entity of this.game.entities.enemies()) {
      if (isSize(entity.standing, ActorSize.Prop)) {
        continue;
      }

      if (requestedPreset === undefined || entity.spawnPreset === requestedPreset) {
        entity.timeout.passed = true;
      }
    }
  }

  private spawnPlayer(): ScriptSignal {
    return this.retry(() => {
      const free = this.game.entities.lowestFreeEntityWithRoom();

      if (free === undefined) {
        return ScriptSignal.Wait;
      }

      const initialized = this.game.spawner.spawn(free, SpawnPreset.Player, SpawnBehavior.Default);

      if (initialized === 'retry') {
        return ScriptSignal.Wait;
      }

      // The first player spawn consumes this update even when allocation accepts without creating.
      return ScriptSignal.Pause;
    });
  }

  /**
   * Spawns `cast` where it enters (`from` names the edge when the family has two), as `behavior`. The
   * label names the spawn for whoever reads the street, in the error for a cast the game does not have
   * and in the artwork check; play otherwise ignores it.
   */
  spawn(cast: EnemyCast, label: string, options: SpawnOptions = {}): ScriptSignal {
    const preset = this.presetOf(cast, label, options.from);
    const command = options.behavior ?? SpawnBehavior.Default;

    return this.retry(() => {
      const free = this.game.entities.lowestFreeEntityWithRoom();
      let accepted = false;

      if (free !== undefined) {
        const initialized = this.game.spawner.spawn(free, preset, command);

        accepted = initialized !== 'retry';

        if (accepted && free.role === EntityKind.Player) {
          return ScriptSignal.Pause;
        }
      }

      if (!accepted && this.encounter.unavailableSpawn === 'retry') {
        return ScriptSignal.Wait;
      }

      return ScriptSignal.Continue;
    });
  }

  waitPast(landmark: number): ScriptSignal {
    return this.absoluteProgressWait(columnAt(this.street, landmark));
  }

  pauseScrolling(): void {
    this.encounter.pauseScrolling();
  }

  /** Releases the scroll gate. */
  resumeScrolling(): void {
    this.encounter.resumeScrolling();
  }

  private absoluteProgressWait(column: number): ScriptSignal {
    // This is the world-column counter, including the original 40-column background prefill.
    return this.retry(() =>
      this.game.camera.hasPassedColumn(column) ? ScriptSignal.Continue : ScriptSignal.Wait,
    );
  }

  waitForEnemies(cast: EnemyCast, label: string, which: EnemyFilter = {}): ScriptSignal {
    const preset = this.presetOf(cast, label, which.from);

    return this.retry(() => {
      const waiting = this.game.entities.countActiveEntitiesAndPresetMatches(preset).matching !== 0;

      this.encounter.unavailableSpawn = waiting ? 'skip' : 'retry';

      return waiting ? ScriptSignal.Wait : ScriptSignal.Continue;
    });
  }

  repeatThrough(landmark: number): ScriptSignal {
    return this.repeatUntilProgress(columnAt(this.street, landmark));
  }

  private repeatUntilProgress(column: number): ScriptSignal {
    const repeat = !this.game.camera.hasPassedColumn(column);

    return this.repeatWave(repeat);
  }

  repeatWhileEnemiesRemain(cast: EnemyCast, label: string, which: EnemyFilter = {}): ScriptSignal {
    const preset = this.presetOf(cast, label, which.from);

    const repeat = this.game.entities.countActiveEntitiesAndPresetMatches(preset).matching !== 0;

    return this.repeatWave(repeat);
  }

  private repeatWave(repeat: boolean): ScriptSignal {
    this.encounter.unavailableSpawn = repeat ? 'skip' : 'retry';
    this.respond(repeat);

    // Keep the branch result until the next update without running the next wave early.
    return repeat ? ScriptSignal.Pause : ScriptSignal.Continue;
  }
}
