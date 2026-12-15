// Expected player and actor state at named stage frames of the recorded tapes. The replay test checks
// them; the coverage matrix reads the checkpoint, life and health facts from the same table.
// Actor identities are the original content IDs. Scores use low/middle/high packed BCD bytes.
export const FLYING_HEART = 16;
export const BOMB = 19;
export const landmarks = {
  'opening-1': {
    39: {
      actors: [
        [0, 10],
        [1, 2],
      ],
      score: [0x25, 2, 0],
    },
    98: { health: 9 },
  },
  'checkpoint-death': {
    46: { drops: [FLYING_HEART] },
    92: { drops: [], score: [0, 0x10, 0] },
    373: { health: 0, lives: 5 },
    425: { level: 4, checkpoint: 2, health: 10, lives: 4 },
    470: { drops: [BOMB] },
  },
  // The complete Level 4 clear earns its checkpoints at the karate guard and the fatty, never loses
  // a life, and passes the wave landmarks at world columns 150, 185 and 225.
  'clear-4': {
    367: { checkpoint: 0, lives: 5 },
    368: { checkpoint: 1, lives: 5 },
    415: { worldColumn: 150 },
    485: { worldColumn: 185 },
    849: { checkpoint: 1 },
    850: { checkpoint: 2 },
    877: { worldColumn: 225 },
    1285: { level: 4, checkpoint: 2, lives: 5 },
    1286: { level: 5, checkpoint: 0, lives: 5 },
  },
  // Complete Level 5 clear from the opening: checkpoint transitions and the successor, no life lost.
  'clear-5': {
    493: { level: 5, checkpoint: 0, lives: 5 },
    494: { level: 5, checkpoint: 1, lives: 5 },
    1547: { level: 5, checkpoint: 1, lives: 5 },
    1548: { level: 5, checkpoint: 2, lives: 5 },
    1709: { level: 5, lives: 5 },
    1710: { level: 6, checkpoint: 0, lives: 5 },
  },
  // Complete Level 7 clear from the opening: checkpoint transitions and the successor, no life lost.
  'clear-7': {
    506: { level: 7, checkpoint: 0, lives: 5 },
    507: { level: 7, checkpoint: 1, lives: 5 },
    1153: { level: 7, lives: 5 },
    1154: { level: 9, checkpoint: 0, lives: 5 },
  },
  // Complete Level 6 clear from the opening: checkpoint transitions and the successor, no life lost.
  'clear-6': {
    288: { level: 6, checkpoint: 0, lives: 5 },
    289: { level: 6, checkpoint: 1, lives: 5 },
    1028: { level: 6, lives: 5 },
    1029: { level: 7, checkpoint: 0, lives: 5 },
  },
  // Complete Level 10 clear from the opening: checkpoint transitions and the successor, no life lost.
  'clear-10': {
    622: { level: 10, checkpoint: 0, lives: 5 },
    623: { level: 10, checkpoint: 1, lives: 5 },
    779: { level: 10, checkpoint: 1, lives: 5 },
    780: { level: 10, checkpoint: 2, lives: 5 },
    1164: { level: 10, lives: 5 },
    1165: { level: 6, checkpoint: 0, lives: 5 },
  },
  // Complete Level 8 clear from the opening: checkpoint transitions and the successor, no life lost.
  'clear-8': {
    353: { level: 8, checkpoint: 0, lives: 5 },
    354: { level: 8, checkpoint: 1, lives: 5 },
    1213: { level: 8, checkpoint: 1, lives: 5 },
    1214: { level: 8, checkpoint: 2, lives: 5 },
    1706: { level: 8, lives: 5 },
    1707: { level: 10, checkpoint: 0, lives: 5 },
  },
  // Complete Level 9 clear from the opening that loses ONE life: both checkpoints, a death after the second (the street
  // restarts at it with a fresh stage clock and full stamina), then the successor with four lives.
  'clear-9': {
    809: { level: 9, checkpoint: 0, lives: 5 },
    810: { level: 9, checkpoint: 1, lives: 5 },
    1837: { level: 9, checkpoint: 1, lives: 5 },
    1838: { level: 9, checkpoint: 2, lives: 5 },
    2299: { level: 9, lives: 5 },
    2300: { level: 9, checkpoint: 2, lives: 4 },
    4223: { level: 9, lives: 4 },
    4224: { level: 8, checkpoint: 0, lives: 4 },
  },
  // Input-only run to a lost life: five lives before the fatal frame, four after, same street and checkpoint.
  'death-1': {
    413: { level: 1, checkpoint: 0, lives: 5 },
    414: { level: 1, checkpoint: 0, lives: 4 },
  },
  // Input-only run to a lost life: five lives before the fatal frame, four after, same street and checkpoint.
  'death-2': {
    507: { level: 2, checkpoint: 0, lives: 5 },
    508: { level: 2, checkpoint: 0, lives: 4 },
  },
  // Input-only run to a lost life: five lives before the fatal frame, four after, same street and checkpoint.
  'death-5': {
    204: { level: 5, checkpoint: 0, lives: 5 },
    205: { level: 5, checkpoint: 0, lives: 4 },
  },
  // Input-only run to a lost life: five lives before the fatal frame, four after, same street and checkpoint.
  'death-7': {
    209: { level: 7, checkpoint: 0, lives: 5 },
    210: { level: 7, checkpoint: 0, lives: 4 },
  },
  // Input-only run to a lost life: five lives before the fatal frame, four after, same street and checkpoint.
  'death-10': {
    134: { level: 10, checkpoint: 0, lives: 5 },
    135: { level: 10, checkpoint: 0, lives: 4 },
  },
  // The menu-started clears of Levels 1 and 3 earn their checkpoints. The recorded state digests of the
  // tag tapes ending-1 and ending-3 include the checkpoint byte, so these frames are the original's.
  'ending-1': {
    443: { level: 1, checkpoint: 0, lives: 5 },
    444: { level: 1, checkpoint: 1, lives: 5 },
  },
  'ending-3': {
    311: { level: 3, checkpoint: 0, lives: 5 },
    312: { level: 3, checkpoint: 1, lives: 5 },
    646: { level: 3, checkpoint: 1, lives: 5 },
    647: { level: 3, checkpoint: 2, lives: 5 },
  },
  // Input-only run to a lost life: five lives before the fatal frame, four after; the street restarts at checkpoint 0.
  'death-3': {
    291: { level: 3, lives: 5 },
    292: { level: 3, checkpoint: 0, lives: 4 },
  },
  // Input-only run to a lost life: five lives before the fatal frame, four after; the street restarts at checkpoint 0.
  'death-8': {
    171: { level: 8, lives: 5 },
    172: { level: 8, checkpoint: 0, lives: 4 },
  },
  // Input-only run to a lost life: five lives before the fatal frame, four after; the street restarts at checkpoint 0.
  'death-9': {
    265: { level: 9, lives: 5 },
    266: { level: 9, checkpoint: 0, lives: 4 },
  },
  // Input-only run to a lost life: five lives before the fatal frame, four after; the street restarts at checkpoint 1.
  'death-4-cp1': {
    605: { level: 4, lives: 5 },
    606: { level: 4, checkpoint: 1, lives: 4 },
  },
  // Input-only run to a lost life: five lives before the fatal frame, four after; the street restarts at checkpoint 1.
  'death-5-cp1': {
    643: { level: 5, lives: 5 },
    644: { level: 5, checkpoint: 1, lives: 4 },
  },
  // Input-only run to a lost life: five lives before the fatal frame, four after; the street restarts at checkpoint 1.
  'death-6-cp1': {
    392: { level: 6, lives: 5 },
    393: { level: 6, checkpoint: 1, lives: 4 },
  },
  // Input-only run to a lost life: five lives before the fatal frame, four after; the street restarts at checkpoint 2.
  'death-10-cp2': {
    865: { level: 10, lives: 5 },
    866: { level: 10, checkpoint: 2, lives: 4 },
  },
  // Input-only run to a lost life deep in the street (world column 174): checkpoint 1 at frame 346, checkpoint 2 at 651,
  // then five lives before the fatal frame and four after; the street restarts at checkpoint 2.
  'death-8-deep': {
    345: { level: 8, checkpoint: 0, lives: 5 },
    346: { level: 8, checkpoint: 1, lives: 5 },
    650: { level: 8, checkpoint: 1, lives: 5 },
    651: { level: 8, checkpoint: 2, lives: 5 },
    1140: { level: 8, lives: 5 },
    1141: { level: 8, checkpoint: 2, lives: 4 },
  },
  // Input-only run to a lost life in the final fight (world column 236, past the 233 columns of the art): checkpoint 1 at
  // frame 810, checkpoint 2 at 1515, then five lives before the fatal frame and four after; the street restarts at checkpoint 2.
  'death-9-deep': {
    809: { level: 9, checkpoint: 0, lives: 5 },
    810: { level: 9, checkpoint: 1, lives: 5 },
    1514: { level: 9, checkpoint: 1, lives: 5 },
    1515: { level: 9, checkpoint: 2, lives: 5 },
    2334: { level: 9, lives: 5 },
    2335: { level: 9, checkpoint: 2, lives: 4 },
  },
  bomb: {
    46: { drops: [BOMB] },
    103: { health: 5 },
  },
  victory: {
    625: { level: 2, checkpoint: 0 },
    626: { level: 2, checkpoint: 1, lives: 5 },
    1066: { level: 2, score: [0x25, 0x13, 0], actors: [[0, 6]] },
    1067: { level: 3, checkpoint: 0, lives: 5, health: 10, score: [0x95, 0x21, 0] },
  },
};
