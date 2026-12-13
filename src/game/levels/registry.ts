import type { GameComponents } from '../components.js';
import {
  Level,
  LEVEL_CHECKPOINTS,
  type LevelCheckpoint,
  type LevelDefinition,
  type LevelScenario,
  type LevelScrollGate,
} from './level.js';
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
const LEVEL_SCENARIOS: readonly LevelScenario[] = [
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

export const LEVEL_DEFINITIONS = LEVEL_SCENARIOS.map((scenario) => scenario.definition);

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

/** Build the level that plays `variant` from the restart point earned at `difficulty`. */
export function createLevel(
  game: GameComponents,
  variant: number,
  difficulty: number,
  scrollGate: LevelScrollGate,
): Level | null {
  const checkpoint: LevelCheckpoint | undefined = LEVEL_CHECKPOINTS[difficulty];
  const scenario = LEVEL_SCENARIOS.find(({ definition }) => definition.id === variant);

  if (!checkpoint || !scenario?.entries.includes(checkpoint)) {
    return null;
  }

  return new Level(game, scenario, checkpoint, scrollGate);
}
