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
import { firstStreet, playFirstStreet } from '../../scenarios/level-one.js';
import { playSecondStreet, secondStreet } from '../../scenarios/level-two.js';
import { playThirdStreet, thirdStreet } from '../../scenarios/level-three.js';
import { fourthStreet, playFourthStreet } from '../../scenarios/level-four.js';
import { fifthStreet, playFifthStreet } from '../../scenarios/level-five.js';
import { playSixthStreet, sixthStreet } from '../../scenarios/level-six.js';
import { playSeventhStreet, seventhStreet } from '../../scenarios/level-seven.js';
import { eighthStreet, playEighthStreet } from '../../scenarios/level-eight.js';
import { ninthStreet, playNinthStreet } from '../../scenarios/level-nine.js';
import { playTenthStreet, tenthStreet } from '../../scenarios/level-ten.js';

const ALL_ENTRIES = LEVEL_CHECKPOINTS;
/** Streets 1, 2, 6 and 7 end at their second encounter; the original has no third restart point. */
const TWO_ENTRIES = ['opening', 'second-encounter'] as const;

/**
 * Every playable street by original variant. IDs identify original content variants; the
 * displayed stage number advances independently, following each definition's `nextId`.
 */
export const ORIGINAL_SCENARIOS: readonly LevelScenario[] = [
  { definition: firstStreet, entries: TWO_ENTRIES, play: playFirstStreet },
  { definition: secondStreet, entries: TWO_ENTRIES, play: playSecondStreet },
  { definition: thirdStreet, entries: ALL_ENTRIES, play: playThirdStreet },
  { definition: fourthStreet, entries: ALL_ENTRIES, play: playFourthStreet },
  { definition: fifthStreet, entries: ALL_ENTRIES, play: playFifthStreet },
  { definition: sixthStreet, entries: TWO_ENTRIES, play: playSixthStreet },
  { definition: seventhStreet, entries: TWO_ENTRIES, play: playSeventhStreet },
  { definition: eighthStreet, entries: ALL_ENTRIES, play: playEighthStreet },
  { definition: ninthStreet, entries: ALL_ENTRIES, play: playNinthStreet },
  { definition: tenthStreet, entries: ALL_ENTRIES, play: playTenthStreet },
];

export const LEVEL_DEFINITIONS = ORIGINAL_SCENARIOS.map((scenario) => scenario.definition);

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
  definition(variant: number): LevelDefinition {
    if (variant === STARTUP_LEVEL_DEFINITION.id) {
      return STARTUP_LEVEL_DEFINITION;
    }

    const found = this.definitions.find((level) => level.id === variant);

    if (!found) {
      throw new RangeError(`Unknown level variant ${String(variant)}`);
    }

    return found;
  }

  /** Build the level that plays `variant` from the restart point earned at `difficulty`. */
  create(
    game: GameComponents,
    variant: number,
    difficulty: number,
    scrollGate: LevelScrollGate,
  ): Level | null {
    const checkpoint: LevelCheckpoint | undefined = LEVEL_CHECKPOINTS[difficulty];
    const scenario = this.scenarios.find(({ definition }) => definition.id === variant);

    if (!checkpoint || !scenario?.entries.includes(checkpoint)) {
      return null;
    }

    return new Level(game, scenario, checkpoint, scrollGate);
  }
}

/** The ten streets of the original game. */
export const ORIGINAL_LEVELS = new LevelRegistry(ORIGINAL_SCENARIOS);

export function getLevelDefinition(variant: number): LevelDefinition {
  return ORIGINAL_LEVELS.definition(variant);
}

export function createLevel(
  game: GameComponents,
  variant: number,
  difficulty: number,
  scrollGate: LevelScrollGate,
): Level | null {
  return ORIGINAL_LEVELS.create(game, variant, difficulty, scrollGate);
}
