import type { GameComponents } from '../components.js';
import {
  LEVEL_CHECKPOINTS,
  type LevelCheckpoint,
  type LevelDefinition,
  type LevelScenario,
  type LevelScrollGate,
} from './definition.js';
import { Level } from './level.js';
import { SceneColor } from '../rendering/scene/colors.js';

/** Variant zero precedes the first playable level; it has no encounter script. */
const STARTUP_LEVEL_DEFINITION = {
  id: 0,
  nextId: 1,
  timeLimitSeconds: 0,
  enemyReach: 0,
  fastMomentum: false,
  backgroundLayout: 0,
  colors: {
    primary: SceneColor.Magenta,
    secondary: SceneColor.LightGray,
    backdrop: SceneColor.BrightCyan,
  },
} as const satisfies LevelDefinition;

/**
 * The streets a game can play and how they follow one another. Progression is the `nextId` of
 * each definition, so a registry with one more scenario (and an earlier street pointing at it)
 * has one more level.
 */
export class LevelRegistry {
  constructor(private readonly scenarios: readonly LevelScenario[]) {}

  get definitions(): readonly LevelDefinition[] {
    return this.scenarios.map((scenario) => scenario.definition);
  }

  /** Return the authored definition itself, without a second configuration table. */
  definition(streetId: number): LevelDefinition {
    if (streetId === STARTUP_LEVEL_DEFINITION.id) {
      return STARTUP_LEVEL_DEFINITION;
    }

    const found = this.definitions.find((level) => level.id === streetId);

    if (!found) {
      throw new RangeError(`Unknown street ${String(streetId)}`);
    }

    return found;
  }

  /** Build the encounter that plays street `streetId` from the restart point earned at `difficulty`. */
  create(
    game: GameComponents,
    streetId: number,
    difficulty: number,
    scrollGate: LevelScrollGate,
  ): Level | null {
    const checkpoint: LevelCheckpoint | undefined = LEVEL_CHECKPOINTS[difficulty];
    const scenario = this.scenarios.find(({ definition }) => definition.id === streetId);

    if (!checkpoint || !scenario?.entries.includes(checkpoint)) {
      return null;
    }

    return new Level(game, scenario, checkpoint, scrollGate);
  }
}
