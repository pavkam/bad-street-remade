import type { ScriptSequence } from '../scripting.js';
import type { StreetPalette } from './appearance.js';
import type { EncounterScene } from './encounter.js';
import type { StreetScenery, UnlistedRestartPoint } from './scenery.js';
import type { StreetPosition } from './progress.js';

/** The names a street's restart points can have; each street lists its own, in the order the player earns them. */
export const STREET_CHECKPOINTS = ['opening', 'second-encounter', 'final-encounter'] as const;

export type StreetCheckpoint = (typeof STREET_CHECKPOINTS)[number];

export type ScrollGate = 'scrolling' | 'encounter-paused' | 'background-held';

/** The strikes of a stage: the attack and the forward-plus-attack of a family of the player's moves. */
export type StrikeFamily = 'combination' | 'repeated' | 'rising' | 'heldLinked' | 'jumpKick';

/** What the player's attack buttons do on a street. */
export interface StreetStrikes {
  readonly family: StrikeFamily;
  /** Whether the street lets the player sweep (the attack button with left held). */
  readonly sweep: boolean;
}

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
  /**
   * The strikes the player has here; undefined on a street where the attack buttons only recover
   * or react (the startup street). Stated on every street, so that one cannot be left out by mistake.
   */
  readonly strikes: StreetStrikes | undefined;
  /** The picture it draws, how far it scrolls and where it restarts. */
  readonly scenery: StreetScenery;
  /** Set for a street that can be entered at a restart point after its last one (see `UnlistedRestartPoint`). */
  readonly unlistedRestartPoint?: UnlistedRestartPoint;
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
  /** Where along the street the camera must have passed for the landmark to be reached. */
  readonly at: StreetPosition;
}
