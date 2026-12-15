import type { BackgroundLayoutId } from '../../data/backgrounds.js';
import type { ScriptSequence } from '../scripting.js';
import type { LevelPalette } from './appearance.js';
import type { EncounterScene } from './level.js';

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
