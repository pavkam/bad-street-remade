import { ArtworkVariant } from '../../data/artwork-rules.js';
import type { GameComponents } from '../components.js';
import { ENTITY_CAPACITY, EntityRole, isUnusedEntityRole } from '../game-rules.js';
import { SpawnPreset } from '../entities/spawn-presets.js';
import { SpawnBehavior } from '../actors/action.js';
import { Script, ScriptSignal } from '../scripting.js';
import type { BackgroundLayoutId } from '../../data/backgrounds.js';
import type { ScriptSequence } from '../scripting.js';
import type { LevelPalette } from './appearance.js';

/** The restart points of a street, in the order the player earns them. */
export const LEVEL_CHECKPOINTS = ['opening', 'second-encounter', 'final-encounter'] as const;

export type LevelCheckpoint = (typeof LEVEL_CHECKPOINTS)[number];

export type LevelScrollGate = 'scrolling' | 'encounter-paused' | 'background-held';

export interface LevelDefinition {
  readonly id: number;
  readonly nextId: number;
  readonly timeLimitSeconds: number;
  /** How close the player must be for an enemy of this street to act on it (the stage's timer value). */
  readonly enemyReach: number;
  /** Whether enemies of this street move at the faster momentum of the second half. */
  readonly fastMomentum: boolean;
  /** The street whose panorama this one draws, when it is not its own. */
  readonly artVariant?: number;
  readonly backgroundLayout: BackgroundLayoutId;
  readonly colors: LevelPalette;
}

/**
 * One street's encounter: its definition, the checkpoints the original game can restart from
 * and the generator that plays them. Method syntax keeps `play` assignable from a street whose
 * entry type is narrower than `LevelCheckpoint`; the registry only plays a listed entry.
 */
export interface LevelScenario {
  readonly definition: LevelDefinition;
  readonly entries: readonly LevelCheckpoint[];
  play(scene: EncounterScene, entry: LevelCheckpoint): ScriptSequence<boolean>;
}

export interface StreetLandmark {
  readonly name: string;
  readonly afterWorldColumn: number;
}

export type EncounterScene = Pick<
  Level,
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

export interface LevelEncounterState {
  initialPlayerPending: boolean;
  unavailableSpawn: 'retry' | 'skip';
  scrollGate: LevelScrollGate;
  finished: boolean;
}

/** Owns encounter execution. Actor allocation, drawing and audio remain in the verified engine. */
export class Level extends Script<boolean> {
  readonly definition: LevelDefinition;
  readonly encounter: LevelEncounterState;
  private spawnedThisTick = 0;

  constructor(
    protected readonly game: GameComponents,
    private readonly scenario: LevelScenario,
    readonly entryCheckpoint: LevelCheckpoint,
    scrollGate: LevelScrollGate,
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

  /** The original level's timeout request excludes the player and the transient body variant. */
  triggerEnemyTimeouts(preset?: SpawnPreset): void {
    const requestedPreset = preset as number | undefined;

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
    this.game.session.active.difficulty++;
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

  spawn(preset: SpawnPreset, label: string, command = SpawnBehavior.Default): ScriptSignal {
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
    return this.absoluteProgressWait(landmark.afterWorldColumn, landmark.name);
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

  waitForEnemies(preset: SpawnPreset, label: string): ScriptSignal {
    this.currentLabel = label;

    return this.retry(() => {
      const waiting = this.game.entities.countActiveEntitiesAndPresetMatches(preset).matching !== 0;

      this.encounter.unavailableSpawn = waiting ? 'skip' : 'retry';

      return waiting ? ScriptSignal.Wait : ScriptSignal.Continue;
    });
  }

  repeatThrough(landmark: StreetLandmark): ScriptSignal {
    return this.repeatUntilProgress(landmark.afterWorldColumn, landmark.name);
  }

  protected repeatUntilProgress(column: number, label: string): ScriptSignal {
    this.currentLabel = label;
    const repeat = !this.game.camera.hasPassedColumn(column);

    return this.repeatWave(repeat);
  }

  repeatWhileEnemiesRemain(preset: SpawnPreset, label: string): ScriptSignal {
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
