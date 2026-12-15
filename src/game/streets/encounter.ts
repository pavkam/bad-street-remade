import { ArtworkVariant } from '../entities/artwork-rules.js';
import type { EntityAssets } from '../entities/assets.js';
import type { EntityPool } from '../entities/pool.js';
import type { PlayerSession } from '../session/players.js';
import type { StreetCamera } from '../world/street-camera.js';
import type { GameComponents } from '../components.js';
import { ENTITY_CAPACITY, EntityRole, isUnusedEntityRole } from '../entities/entity-slots.js';
import { castEntry, type EnemyCast, type EntrySide } from '../entities/entry.js';
import { SpawnPreset } from '../entities/spawn-presets.js';
import { SpawnBehavior } from '../actors/action.js';
import { Script, type ScriptSequence, ScriptSignal } from '../scripting.js';
import type {
  ScrollGate,
  StreetCheckpoint,
  StreetDefinition,
  StreetLandmark,
  StreetScenario,
} from './definition.js';
import { columnAt } from './progress.js';

export type EncounterScene = Pick<
  Encounter,
  | 'spawnPlayer'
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
  initialPlayerPending: boolean;
  unavailableSpawn: 'retry' | 'skip';
  scrollGate: ScrollGate;
  finished: boolean;
}

/** What an encounter reads of the game: the camera, the actors' pool and assets, the player and the spawn presets. */
export interface EncounterContext {
  readonly camera: Pick<StreetCamera, 'hasPassedColumn'>;
  readonly entities: Pick<
    EntityPool,
    | 'checkSpawnCapacityAndFindSlot'
    | 'countActiveEntitiesAndPresetMatches'
    | 'items'
    | 'playerEntitySlot'
  >;
  readonly entityAssets: Pick<EntityAssets, 'initializeEntityFromDescriptor'>;
  readonly session: Pick<PlayerSession, 'active'>;
  readonly spawns: GameComponents['spawns'];
}

/** Owns encounter execution. Actor allocation, drawing and audio remain in the verified engine. */
export class Encounter extends Script<boolean> {
  readonly definition: StreetDefinition;
  readonly encounter: EncounterState;
  private spawnedThisTick = 0;

  constructor(
    protected readonly game: EncounterContext,
    private readonly scenario: StreetScenario,
    readonly entryCheckpoint: StreetCheckpoint,
    scrollGate: ScrollGate,
  ) {
    super();
    this.definition = scenario.definition;
    this.encounter = {
      initialPlayerPending: true,
      unavailableSpawn: 'retry',
      scrollGate,
      finished: false,
    };
  }

  protected override execute(): ScriptSequence<boolean> {
    return this.scenario.play(this, this.entryCheckpoint);
  }

  advance(): { spawned: number } {
    if (this.encounter.finished) {
      return { spawned: 0 };
    }

    this.spawnedThisTick = 0;
    this.encounter.finished = this.tick().finished;

    return { spawned: this.spawnedThisTick };
  }

  /** The engine's preset number of the spawn that `cast` enters by (recorded fixtures name it). */
  private presetOf(cast: EnemyCast, from?: EntrySide): SpawnPreset {
    const spawn = castEntry(cast, from);
    const found = Object.values(SpawnPreset).find(
      (preset): preset is SpawnPreset =>
        typeof preset === 'number' && this.game.spawns[preset] === spawn,
    );

    if (found === undefined) {
      throw new RangeError('The enemy cast is not registered with the game');
    }

    return found;
  }

  /** The original level's timeout request excludes the player and the transient body variant. */
  triggerEnemyTimeouts(cast?: EnemyCast, which: EnemyFilter = {}): void {
    const requestedPreset: number | undefined = cast && this.presetOf(cast, which.from);

    for (let slot = ENTITY_CAPACITY - 1; slot >= 0; slot--) {
      const actor = this.game.entities.items[slot];

      if (
        !actor ||
        isUnusedEntityRole(actor.role) ||
        actor.assetVariant === ArtworkVariant.Prop ||
        slot === this.game.entities.playerEntitySlot
      ) {
        continue;
      }

      if (requestedPreset === undefined || actor.spawnPreset === requestedPreset) {
        actor.timeoutTrigger = 1;
      }
    }
  }

  /** Checkpoints remain per-player session progress while encounter ownership moves into levels. */
  advanceCheckpoint(): void {
    this.game.session.active.checkpoint++;
  }

  spawnPlayer(label: string): ScriptSignal {
    this.currentLabel = label;

    return this.retry(() => {
      const free = this.game.entities.checkSpawnCapacityAndFindSlot();

      if (!free.available) {
        return ScriptSignal.Wait;
      }

      const result = this.game.entityAssets.initializeEntityFromDescriptor(
        free.slot,
        SpawnPreset.Player,
        SpawnBehavior.Default,
      );

      if (!result.accepted) {
        return ScriptSignal.Wait;
      }

      this.spawnedThisTick += Number(result.initialized);
      this.encounter.initialPlayerPending = false;

      // The first player spawn consumes this update even when allocation accepts without creating.
      return ScriptSignal.Pause;
    });
  }

  /** Spawns `cast` where it enters (`from` names the edge when the family has two), as `behavior`. */
  spawn(cast: EnemyCast, label: string, options: SpawnOptions = {}): ScriptSignal {
    const preset = this.presetOf(cast, options.from);
    const command = options.behavior ?? SpawnBehavior.Default;

    this.currentLabel = label;

    return this.retry(() => {
      const free = this.game.entities.checkSpawnCapacityAndFindSlot();
      let accepted = false;

      if (free.available) {
        const result = this.game.entityAssets.initializeEntityFromDescriptor(
          free.slot,
          preset,
          command,
        );

        accepted = result.accepted;
        this.spawnedThisTick += Number(result.initialized);

        if (accepted && this.game.entities.items[free.slot]?.role === EntityRole.Player) {
          return ScriptSignal.Pause;
        }
      }

      if (!accepted && this.encounter.unavailableSpawn === 'retry') {
        return ScriptSignal.Wait;
      }

      return ScriptSignal.Continue;
    });
  }

  waitPast(landmark: StreetLandmark): ScriptSignal {
    return this.absoluteProgressWait(columnAt(this.definition, landmark.at), landmark.name);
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

  protected absoluteProgressWait(column: number, label: string): ScriptSignal {
    this.currentLabel = label;

    // This is the world-column counter, including the original 40-column background prefill.
    return this.retry(() =>
      this.game.camera.hasPassedColumn(column) ? ScriptSignal.Continue : ScriptSignal.Wait,
    );
  }

  waitForEnemies(cast: EnemyCast, label: string, which: EnemyFilter = {}): ScriptSignal {
    const preset = this.presetOf(cast, which.from);

    this.currentLabel = label;

    return this.retry(() => {
      const waiting = this.game.entities.countActiveEntitiesAndPresetMatches(preset).matching !== 0;

      this.encounter.unavailableSpawn = waiting ? 'skip' : 'retry';

      return waiting ? ScriptSignal.Wait : ScriptSignal.Continue;
    });
  }

  repeatThrough(landmark: StreetLandmark): ScriptSignal {
    return this.repeatUntilProgress(columnAt(this.definition, landmark.at), landmark.name);
  }

  protected repeatUntilProgress(column: number, label: string): ScriptSignal {
    this.currentLabel = label;
    const repeat = !this.game.camera.hasPassedColumn(column);

    return this.repeatWave(repeat);
  }

  repeatWhileEnemiesRemain(cast: EnemyCast, label: string, which: EnemyFilter = {}): ScriptSignal {
    const preset = this.presetOf(cast, which.from);

    this.currentLabel = label;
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
