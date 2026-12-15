import type { BackgroundLayoutId } from '../../data/backgrounds.js';
import type { ScriptSequence } from '../scripting.js';
import type { StreetPalette } from './appearance.js';
import type { EncounterScene } from './encounter.js';
import type { StreetPosition } from './progress.js';

/** The restart points of a street, in the order the player earns them. */
export const STREET_CHECKPOINTS = ['opening', 'second-encounter', 'final-encounter'] as const;

export type StreetCheckpoint = (typeof STREET_CHECKPOINTS)[number];

export type ScrollGate = 'scrolling' | 'encounter-paused' | 'background-held';

export interface StreetDefinition {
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
  readonly colors: StreetPalette;
}

/**
 * One street's encounter: its definition, the checkpoints the original game can restart from
 * and the generator that plays them. Method syntax keeps `play` assignable from a street whose
 * entry type is narrower than `StreetCheckpoint`; the registry only plays a listed entry.
 */
export interface StreetScenario {
  readonly definition: StreetDefinition;
  readonly entries: readonly StreetCheckpoint[];
  play(scene: EncounterScene, entry: StreetCheckpoint): ScriptSequence<boolean>;
}

export interface StreetLandmark {
  readonly name: string;
  /** Where along the street the camera must have passed for the landmark to be reached. */
  readonly at: StreetPosition;
}
