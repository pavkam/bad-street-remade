import type { GameComponents } from '../components.js';
import type { Level, LevelCheckpoint, LevelDefinition, LevelScrollGate } from './level.js';
import { SceneColor } from '../rendering/scene/colors.js';
import { LEVEL_ONE_DEFINITION, LevelOne } from './level_one.js';
import { LEVEL_TWO_DEFINITION, LevelTwo } from './level_two.js';
import { LEVEL_THREE_DEFINITION, LevelThree } from './level_three.js';
import { LEVEL_FOUR_DEFINITION, LevelFour } from './level_four.js';
import { LEVEL_FIVE_DEFINITION, LevelFive } from './level_five.js';
import { LEVEL_SIX_DEFINITION, LevelSix } from './level_six.js';
import { LEVEL_SEVEN_DEFINITION, LevelSeven } from './level_seven.js';
import { LEVEL_EIGHT_DEFINITION, LevelEight } from './level_eight.js';
import { LEVEL_NINE_DEFINITION, LevelNine } from './level_nine.js';
import { LEVEL_TEN_DEFINITION, LevelTen } from './level_ten.js';

/** IDs identify original content variants; the displayed stage number advances independently. */
export const LEVEL_DEFINITIONS = [
  LEVEL_ONE_DEFINITION,
  LEVEL_TWO_DEFINITION,
  LEVEL_THREE_DEFINITION,
  LEVEL_FOUR_DEFINITION,
  LEVEL_FIVE_DEFINITION,
  LEVEL_SIX_DEFINITION,
  LEVEL_SEVEN_DEFINITION,
  LEVEL_EIGHT_DEFINITION,
  LEVEL_NINE_DEFINITION,
  LEVEL_TEN_DEFINITION,
] as const;

/** Variant zero precedes the first playable level; it has no encounter script. */
const STARTUP_LEVEL_DEFINITION = {
  id: 0,
  nextId: 1,
  timeLimitSeconds: 0,
  backgroundLayout: 0,
  colors: {
    primary: SceneColor.Magenta,
    secondary: SceneColor.LightGray,
    backdrop: SceneColor.BrightCyan,
  },
} as const satisfies LevelDefinition;

/** Return the authored definition itself, without a second configuration table. */
export function getLevelDefinition(variant: number): LevelDefinition {
  if (variant === STARTUP_LEVEL_DEFINITION.id) {
    return STARTUP_LEVEL_DEFINITION;
  }

  const definition = LEVEL_DEFINITIONS.find((level) => level.id === variant);

  if (!definition) {
    throw new RangeError(`Unknown level variant ${String(variant)}`);
  }

  return definition;
}

export function createLevel(
  game: GameComponents,
  variant: number,
  difficulty: number,
  scrollGate: LevelScrollGate,
): Level | null {
  let checkpoint: LevelCheckpoint;

  switch (difficulty) {
    case 0:
      checkpoint = 'opening';
      break;
    case 1:
      checkpoint = 'second-encounter';
      break;
    case 2:
      checkpoint = 'final-encounter';
      break;
    default:
      return null;
  }

  switch (variant) {
    case 1: {
      if (checkpoint === 'final-encounter') {
        return null;
      }

      return new LevelOne(game, checkpoint, scrollGate);
    }

    case 2: {
      if (checkpoint === 'final-encounter') {
        return null;
      }

      return new LevelTwo(game, checkpoint, scrollGate);
    }

    case 3: {
      return new LevelThree(game, checkpoint, scrollGate);
    }

    case 4: {
      return new LevelFour(game, checkpoint, scrollGate);
    }

    case 5: {
      return new LevelFive(game, checkpoint, scrollGate);
    }

    case 6: {
      if (checkpoint === 'final-encounter') {
        return null;
      }

      return new LevelSix(game, checkpoint, scrollGate);
    }

    case 7: {
      if (checkpoint === 'final-encounter') {
        return null;
      }

      return new LevelSeven(game, checkpoint, scrollGate);
    }

    case 8: {
      return new LevelEight(game, checkpoint, scrollGate);
    }

    case 9: {
      return new LevelNine(game, checkpoint, scrollGate);
    }

    case 10: {
      return new LevelTen(game, checkpoint, scrollGate);
    }

    default:
      return null;
  }
}
