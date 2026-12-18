import { deathRoutes, endingRoutes, keyEdges, openingClearRoutes } from './ending-routes.mjs';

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
    ending: { successor: 3, arrival: 1142, display: 3 },
    name: 'input-only clear from the menu, earned checkpoint and time bonus, enters variant 3',
    level: 2,
    checkpoint: 0,
    frames: 1165,
    // Recorded key edges for the winning run. All decisions stay fixed during playback.
    inputs: keyEdges({
      ArrowRight: [
        1, 261, 265, 281, 285, 301, 305, 325, 329, 361, 373, 381, 389, 393, 401, 405, 413, 417, 429,
        441, 445, 449, 457, 461, 473, 485, 489, 493, 497, 505, 521, 529, 545, 549, 569, 573, 577,
        593, 617, 625, 633, 637, 641, 653, 661, 677, 705, 709, 713, 717, 761, 773, 777, 789, 793,
        801, 821, 825, 845, 853, 861, 869, 885, 889, 893, 897, 909, 913, 921, 925, 949, 957, 985,
        993, 1009, 1013, 1025, 1029, 1037, 1041, 1053, 1061, 1077, 1081, 1093, 1101, 1105, 1109,
        1121, 1125,
      ],
      ArrowLeft: [
        369, 373, 425, 429, 469, 473, 485, 489, 493, 497, 533, 545, 553, 557, 561, 565, 593, 613,
        625, 633, 657, 661, 697, 705, 729, 737, 741, 745, 749, 753, 757, 761, 773, 777, 801, 813,
        841, 845, 853, 861, 897, 909, 913, 917, 925, 929, 937, 941, 965, 985, 993, 997, 1001, 1009,
        1041, 1045, 1065, 1077, 1085, 1093, 1109, 1113, 1117, 1121, 1125, 1129, 1133,
      ],
      ArrowUp: [
        245, 257, 269, 281, 289, 301, 305, 317, 333, 369, 381, 389, 393, 401, 405, 413, 429, 437,
        465, 469, 581, 593, 637, 657, 665, 677, 681, 693, 825, 837, 969, 981, 1133,
      ],
      ArrowDown: [
        373, 377, 417, 425, 449, 457, 461, 465, 473, 477, 485, 493, 497, 501, 505, 521, 529, 537,
        545, 557, 613, 621, 625, 629, 633, 637, 657, 661, 677, 681, 709, 713, 717, 729, 745, 749,
        753, 757, 761, 765, 773, 781, 813, 821, 837, 845, 861, 865, 869, 873, 889, 893, 913, 925,
        933, 937, 941, 953, 961, 965, 985, 989, 997, 1001, 1009, 1025, 1029, 1037, 1049, 1053, 1061,
        1065, 1077, 1089, 1113, 1117, 1121, 1125, 1129, 1133,
      ],
      Enter: [
        18, 180, 194, 230, 257, 261, 265, 269, 285, 289, 321, 325, 329, 333, 389, 393, 401, 405,
        417, 425, 437, 441, 449, 469, 477, 485, 505, 509, 521, 529, 541, 545, 549, 553, 577, 581,
        597, 609, 621, 625, 629, 633, 653, 657, 721, 725, 733, 737, 741, 745, 749, 753, 757, 761,
        765, 769, 797, 813, 821, 825, 849, 853, 869, 873, 889, 897, 901, 905, 917, 921, 933, 941,
        961, 965, 989, 993, 1001, 1009, 1013, 1017, 1021, 1037, 1057, 1061, 1073, 1077, 1081, 1085,
        1097, 1101, 1105, 1109, 1113, 1121, 1129, 1133,
      ],
    }),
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
    completionCountdown: 250,
  };
}
