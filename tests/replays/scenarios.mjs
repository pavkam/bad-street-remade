import { completionOfByte } from '../adapters/stage-completion.mjs';
import { deathRoutes, endingRoutes, openingClearRoutes } from './ending-routes.mjs';

// Input edges are applied immediately after the numbered stage frame has been presented.
const fight = [
  [1, 'ArrowRight', true],
  [25, 'Enter', true],
  [112, 'Enter', false],
  [112, 'ArrowRight', false],
  [118, 'ArrowUp', true],
  [118, 'Enter', true],
  [144, 'Enter', false],
  [144, 'ArrowUp', false],
];

export const scenarios = [
  ...Array.from({ length: 10 }, (_, index) => ({
    id: `opening-${index + 1}`,
    name: 'opening fight',
    level: index + 1,
    checkpoint: 0,
    frames: 150,
    inputs: fight,
  })),
  {
    id: 'checkpoint-death',
    name: 'heart pickup, fatal hits and checkpoint restart',
    level: 4,
    checkpoint: 2,
    frames: 500,
    inputs: [],
  },
  {
    id: 'bomb',
    name: 'bomb drop and explosion',
    level: 7,
    checkpoint: 1,
    frames: 120,
    inputs: [],
  },
  {
    id: 'victory',
    start: 'menu',
    ending: { successor: 3, arrival: 1067, display: 3 },
    name: 'input-only clear from the menu, earned checkpoint and time bonus, enters variant 3',
    level: 2,
    checkpoint: 0,
    frames: 1090,
    // Recorded key edges for the winning run. All decisions stay fixed during playback.
    inputs: [
      [1, 'ArrowRight', true],
      [18, 'Enter', true],
      [180, 'Enter', false],
      [194, 'Enter', true],
      [230, 'Enter', false],
      [256, 'Enter', true],
      [296, 'Enter', false],
      [298, 'Enter', true],
      [309, 'Enter', false],
      [321, 'Enter', true],
      [356, 'Enter', false],
      [407, 'Enter', true],
      [435, 'Enter', false],
      [489, 'Enter', true],
      [504, 'Enter', false],
      [528, 'Enter', true],
      [610, 'Enter', false],
      [629, 'Enter', true],
      [656, 'Enter', false],
      [721, 'Enter', true],
      [756, 'Enter', false],
      [762, 'Enter', true],
      [792, 'Enter', false],
      [848, 'Enter', true],
      [945, 'Enter', false],
    ],
  },
  ...endingRoutes,
  ...openingClearRoutes,
  ...deathRoutes,
];

export function entryState(scenario) {
  if (scenario.ending) {
    return scenario.checkpointSeed ?? {};
  }

  const { level, checkpoint } = scenario;
  const display = { 8: 9, 9: 8 }[level] ?? level;

  if (checkpoint === 0) {
    // The controller advances from the menu selection. Levels 1–3 can be selected on a fresh menu.
    if (level <= 3) {
      return {};
    }

    const previous = display - 1;
    const predecessor = { 8: 9, 9: 7, 10: 8 }[level] ?? level - 1;

    return {
      variant: predecessor,
      stageTens: 48 + Math.floor(previous / 10),
      stageOnes: 48 + (previous % 10),
    };
  }

  // A checkpoint save enters its current level without awarding a completion bonus.
  const stageOnes = 48 + (display % 10);

  return {
    variant: level,
    difficulty: checkpoint,
    stageTens: 48 + Math.floor(display / 10),
    stageOnes,
    progress: stageOnes,
    completion: completionOfByte(250),
  };
}
