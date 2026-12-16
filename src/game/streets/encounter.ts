import { ActorSize, isSize } from '../entities/street-room.js';
import type { EntityAssets } from '../entities/assets.js';
import { EntityKind } from '../entities/kinds.js';
import type { EntityPool } from '../entities/pool.js';
import type { PlayerSession } from '../session/players.js';
import type { StreetCamera } from '../world/street-camera.js';
import type { GameComponents } from '../components.js';
import { type ActorSpawn, castEntry, type EnemyCast, type EntrySide } from '../entities/entry.js';
import { SpawnPreset } from '../entities/spawn-presets.js';
import { SpawnBehavior } from '../actors/action.js';
import { Script, type ScriptSequence, ScriptSignal } from '../scripting.js';
import { panoramaLength } from '../rendering/scene/panorama.js';
import type { ScrollGate, Street } from './street.js';

/** A percentage counts the whole street as this. */
export const WHOLE_STREET_PERCENT = 100;

/**
 * The world column of a place along a street, given as a percentage of its length (0 is where the
 * street starts, 100 its end gate). Percentages carry two decimals, so rounding to the nearest column
 * reproduces every authored column: the error of a two-decimal percentage is at most 0.005% of a
 * street, about a hundredth of a column.
 */
export function columnAt(street: Street, percent: number): number {
  return Math.round((panoramaLength(street.panorama) * percent) / WHOLE_STREET_PERCENT);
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

/** The name of the preset of the spawn that `cast` enters by; a cast the game does not have is an error. */
function presetOf(
  spawns: Readonly<Record<string, ActorSpawn>>,
  cast: EnemyCast,
  from?: EntrySide,
): string {
  const spawn = castEntry(cast, from);
  const preset = Object.keys(spawns).find((name) => spawns[name] === spawn);

  if (preset === undefined) {
    throw new RangeError('The enemy cast is not registered with the game');
  }

  return preset;
}

/** Which enemies of a family: those that entered from one edge, or all of a one-entry family. */
interface EnemyFilter {
  readonly from?: EntrySide;
}

interface SpawnOptions extends EnemyFilter {
  readonly behavior?: SpawnBehavior;
}

export interface EncounterState {
  unavailableSpawn: 'retry' | 'skip';
  scrollGate: ScrollGate;
  finished: boolean;
}

/** What an encounter reads of the game: the camera, the actors' pool and assets, the player and the spawn presets. */
export interface EncounterContext {
  readonly camera: Pick<StreetCamera, 'hasPassedColumn'>;
  readonly entities: Pick<
    EntityPool,
    'findSpawnEntity' | 'countActiveEntitiesAndPresetMatches' | 'enemies' | 'items'
  >;
  readonly entityAssets: Pick<EntityAssets, 'initializeEntityFromDescriptor'>;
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
    this.encounter = {
      unavailableSpawn: 'retry',
      scrollGate: 'scrolling',
      finished: false,
    };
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

  /** The original street's timeout request excludes the player and the transient body variant. */
  triggerEnemyTimeouts(cast?: EnemyCast, which: EnemyFilter = {}): void {
    const requestedPreset: string | undefined =
      cast && presetOf(this.game.spawns, cast, which.from);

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
      const free = this.game.entities.findSpawnEntity();

      if (free === undefined) {
        return ScriptSignal.Wait;
      }

      const initialized = this.game.entityAssets.initializeEntityFromDescriptor(
        free,
        SpawnPreset.Player,
        SpawnBehavior.Default,
      );

      if (initialized === 'retry') {
        return ScriptSignal.Wait;
      }

      // The first player spawn consumes this update even when allocation accepts without creating.
      return ScriptSignal.Pause;
    });
  }

  /**
   * Spawns `cast` where it enters (`from` names the edge when the family has two), as `behavior`. The
   * label names the spawn for whoever reads the street (and for the artwork check); play ignores it.
   */
  spawn(cast: EnemyCast, _label: string, options: SpawnOptions = {}): ScriptSignal {
    const preset = presetOf(this.game.spawns, cast, options.from);
    const command = options.behavior ?? SpawnBehavior.Default;

    return this.retry(() => {
      const free = this.game.entities.findSpawnEntity();
      let accepted = false;

      if (free !== undefined) {
        const initialized = this.game.entityAssets.initializeEntityFromDescriptor(
          free,
          preset,
          command,
        );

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
    this.encounter.scrollGate = 'encounter-paused';
  }

  /** Releases the scroll gate. */
  resumeScrolling(): void {
    this.encounter.scrollGate = 'scrolling';
  }

  private absoluteProgressWait(column: number): ScriptSignal {
    // This is the world-column counter, including the original 40-column background prefill.
    return this.retry(() =>
      this.game.camera.hasPassedColumn(column) ? ScriptSignal.Continue : ScriptSignal.Wait,
    );
  }

  waitForEnemies(cast: EnemyCast, _label: string, which: EnemyFilter = {}): ScriptSignal {
    const preset = presetOf(this.game.spawns, cast, which.from);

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

  repeatWhileEnemiesRemain(cast: EnemyCast, _label: string, which: EnemyFilter = {}): ScriptSignal {
    const preset = presetOf(this.game.spawns, cast, which.from);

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

/**
 * Plays every stretch of every street once against a scene that only checks the casts it names
 * (a repeat is answered no), so a street naming a cast the game does not have is refused when the
 * game is built, naming the street and the line of its script, not when play reaches that spawn.
 */
export function checkStreetCasts(
  streets: readonly Street[],
  spawns: Readonly<Record<string, ActorSpawn>>,
): void {
  for (const street of streets) {
    const named = (
      verb: string,
      cast: EnemyCast,
      label: string,
      from?: EntrySide,
    ): ScriptSignal => {
      try {
        presetOf(spawns, cast, from);
      } catch (error) {
        throw new RangeError(
          `Street ${String(street.id)} ${verb} "${label}", a cast the game does not have`,
          { cause: error },
        );
      }

      return ScriptSignal.Continue;
    };

    const scene: EncounterScene = {
      street,
      spawn: (cast, label, options) => named('spawns', cast, label, options?.from),
      waitForEnemies: (cast, label, which) => named('waits for', cast, label, which?.from),
      repeatWhileEnemiesRemain: (cast, label, which) =>
        named('repeats while it has', cast, label, which?.from),
      repeatThrough: () => ScriptSignal.Continue,
      waitPast: () => ScriptSignal.Continue,
      triggerEnemyTimeouts: () => undefined,
      pauseScrolling: () => undefined,
      resumeScrolling: () => undefined,
    };

    for (const stretch of street.checkpoints) {
      const script = stretch.play(scene);

      for (let step = script.next(); step.done !== true; step = script.next(false)) {
        // Each call has checked itself; nothing is read of the signal.
      }
    }
  }
}
