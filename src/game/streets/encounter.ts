import { restartAt } from './street.js';
import { ActorSize, isSize } from '../entities/street-room.js';
import type { EntityAssets } from '../entities/assets.js';
import { EntityKind } from '../entities/kinds.js';
import type { EntityPool } from '../entities/pool.js';
import type { PlayerSession } from '../session/players.js';
import type { StreetCamera } from '../world/street-camera.js';
import type { GameComponents } from '../components.js';
import { castEntry, type EnemyCast, type EntrySide } from '../entities/entry.js';
import { SpawnPreset } from '../entities/spawn-presets.js';
import { SpawnBehavior } from '../actors/action.js';
import { Script, type ScriptSequence, ScriptSignal } from '../scripting.js';
import { panoramaLength } from '../rendering/scene/panorama.js';
import type { ScrollGate, Street } from './street.js';

/** A percentage counts the whole street as this. */
export const WHOLE_STREET_PERCENT = 100;

/** How many world columns a street scrolls before the end gate holds the picture: its picture's width. */
export function streetLength(street: Street): number {
  return panoramaLength(street.panorama);
}

/**
 * The world column of a place along a street, given as a percentage of its length (0 is where the
 * street starts, 100 its end gate). Percentages carry two decimals, so rounding to the nearest column
 * reproduces every authored column: the error of a two-decimal percentage is at most 0.005% of a
 * street, about a hundredth of a column.
 */
export function columnAt(street: Street, percent: number): number {
  return Math.round((streetLength(street) * percent) / WHOLE_STREET_PERCENT);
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
  | 'advanceCheckpoint'
  | 'resumeAtNextCheckpoint'
>;

/** Which enemies of a family: those that entered from one edge, or all of a one-entry family. */
export interface EnemyFilter {
  readonly from?: EntrySide;
}

export interface SpawnOptions extends EnemyFilter {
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

    for (const checkpoint of this.street.checkpoints.slice(this.firstCheckpoint)) {
      yield* checkpoint.play(this);
    }
  }

  advance(): void {
    if (this.encounter.finished) {
      return;
    }

    this.encounter.finished = this.tick().finished;
  }

  /** The name of the preset of the spawn that `cast` enters by. */
  private presetOf(cast: EnemyCast, from?: EntrySide): string {
    const spawn = castEntry(cast, from);
    const preset = Object.keys(this.game.spawns).find((name) => this.game.spawns[name] === spawn);

    if (preset === undefined) {
      throw new RangeError('The enemy cast is not registered with the game');
    }

    return preset;
  }

  /** The original street's timeout request excludes the player and the transient body variant. */
  triggerEnemyTimeouts(cast?: EnemyCast, which: EnemyFilter = {}): void {
    const requestedPreset: string | undefined = cast && this.presetOf(cast, which.from);

    for (const entity of this.game.entities.enemies()) {
      if (isSize(entity.standing, ActorSize.Prop)) {
        continue;
      }

      if (requestedPreset === undefined || entity.spawnPreset === requestedPreset) {
        entity.timeout.passed = true;
      }
    }
  }

  /** Earns the next restart point: the checkpoint is the player's, not the street's. */
  advanceCheckpoint(): void {
    const player = this.game.session.active;
    const restart = restartAt(this.street, player.checkpoint);

    // The next one after the checkpoint the stage opened as, which is not the player's number when
    // that was a restart point the street does not list (see `restartAt`).
    player.checkpoint = (restart?.index ?? player.checkpoint) + 1;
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
    const preset = this.presetOf(cast, options.from);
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

  /** Release the scroll gate without earning the checkpoint yet; a spawn may sit between the two. */
  resumeScrolling(): void {
    this.encounter.scrollGate = 'scrolling';
  }

  resumeAtNextCheckpoint(): void {
    this.resumeScrolling();
    this.advanceCheckpoint();
  }

  private absoluteProgressWait(column: number): ScriptSignal {
    // This is the world-column counter, including the original 40-column background prefill.
    return this.retry(() =>
      this.game.camera.hasPassedColumn(column) ? ScriptSignal.Continue : ScriptSignal.Wait,
    );
  }

  waitForEnemies(cast: EnemyCast, _label: string, which: EnemyFilter = {}): ScriptSignal {
    const preset = this.presetOf(cast, which.from);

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
    const preset = this.presetOf(cast, which.from);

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
