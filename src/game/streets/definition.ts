import type { ScriptSequence } from '../scripting.js';
import type { StreetPalette } from './appearance.js';
import type { EncounterScene } from './encounter.js';
import type { StreetScenery } from './scenery.js';
import type { StreetPosition } from './progress.js';

/** The names a street's restart points can have; each street lists its own, in the order the player earns them. */
export const STREET_CHECKPOINTS = ['opening', 'second-encounter', 'final-encounter'] as const;

export type StreetCheckpoint = (typeof STREET_CHECKPOINTS)[number];

export type ScrollGate = 'scrolling' | 'encounter-paused' | 'background-held';

export interface StreetDefinition {
  readonly id: number;
  readonly nextId: number;
  readonly timeLimitSeconds: number;
  /** How close the player must be for an enemy of this street to act on it, in world units. */
  readonly enemyReach: number;
  /**
   * Whether the player's jump momentum decays faster on this street (`GameParameters.jump.momentumDecay`:
   * 3 an update instead of 2), so a running jump carries less far. It does not touch enemies.
   */
  readonly fastMomentum: boolean;
  /** The picture it draws, how far it scrolls and where it restarts. */
  readonly scenery: StreetScenery;
  readonly colors: StreetPalette;
}

/**
 * One street's encounter: its definition (whose scenery lists the checkpoints a stage can restart
 * from) and the generator that plays them. Method syntax keeps `play` assignable from a street
 * whose entry type is narrower than `StreetCheckpoint`; the registry only plays a listed entry.
 */
export interface StreetScenario {
  readonly definition: StreetDefinition;
  play(scene: EncounterScene, entry: StreetCheckpoint): ScriptSequence<boolean>;
}

export interface StreetLandmark {
  readonly name: string;
  /** Where along the street the camera must have passed for the landmark to be reached. */
  readonly at: StreetPosition;
}
