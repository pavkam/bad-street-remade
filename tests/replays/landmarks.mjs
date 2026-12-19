// Expected player and actor state at named stage frames of the recorded tapes. The replay test checks
// them; the coverage matrix reads the checkpoint, life and health facts from the same table.
// Units are named by kind; scores are in points.
export const FLYING_HEART = 'flying-heart';
export const BOMB = 'bomb';
export const landmarks = {
  'opening-1': {
    39: {
      actors: [
        ['player', 10],
        ['thug', 2],
      ],
      score: 225,
    },
    98: { health: 9 },
  },
  'checkpoint-death': {
    46: { drops: [FLYING_HEART] },
    92: { drops: [], score: 1000 },
    373: { health: 0, lives: 5 },
    425: { level: 4, checkpoint: 2, health: 10, lives: 4 },
    470: { drops: [BOMB] },
  },
  // The complete Level 4 clear earns its checkpoints at the Black Belt guard and the bruiser, never loses
  // a life, and passes the wave landmarks at world columns 150, 185 and 225.
  'clear-4': {
    367: { checkpoint: 0, lives: 5 },
    368: { checkpoint: 1, lives: 5 },
    415: { worldColumn: 150 },
    485: { worldColumn: 185 },
    849: { checkpoint: 1 },
    850: { checkpoint: 2 },
    877: { worldColumn: 225 },
    1203: { level: 4, checkpoint: 2, lives: 5 },
    1204: { level: 5, checkpoint: 0, lives: 5 },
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
    232: { level: 6, checkpoint: 0, lives: 5 },
    233: { level: 6, checkpoint: 1, lives: 5 },
    1905: { level: 6, lives: 5 },
    1906: { level: 7, checkpoint: 0, lives: 5 },
  },
  // Complete Level 10 clear from the opening: checkpoint transitions and the successor, no life lost.
  'clear-10': {
    399: { level: 10, checkpoint: 0, lives: 5 },
    400: { level: 10, checkpoint: 1, lives: 5 },
    556: { level: 10, checkpoint: 1, lives: 5 },
    557: { level: 10, checkpoint: 2, lives: 5 },
    1095: { level: 10, lives: 5 },
    1096: { level: 6, checkpoint: 0, lives: 5 },
  },
  // Complete Level 8 clear from the opening: checkpoint transitions and the successor, no life lost.
  'clear-8': {
    345: { level: 8, checkpoint: 0, lives: 5 },
    346: { level: 8, checkpoint: 1, lives: 5 },
    750: { level: 8, checkpoint: 1, lives: 5 },
    751: { level: 8, checkpoint: 2, lives: 5 },
    1116: { level: 8, lives: 5 },
    1117: { level: 10, checkpoint: 0, lives: 5 },
  },
  // Complete Level 9 clear from the opening that loses ONE life: both checkpoints, a death after the second (the street
  // restarts at it with a fresh stage clock and full stamina), then the successor with four lives.
  'clear-9': {
    809: { level: 9, checkpoint: 0, lives: 5 },
    810: { level: 9, checkpoint: 1, lives: 5 },
    1379: { level: 9, checkpoint: 1, lives: 5 },
    1380: { level: 9, checkpoint: 2, lives: 5 },
    1907: { level: 9, lives: 5, health: 0 },
    1908: { level: 9, checkpoint: 2, lives: 4, health: 10 },
    3306: { level: 9, lives: 4 },
    3307: { level: 8, checkpoint: 0, lives: 4 },
  },
  // Input-only run to a lost life: five lives before the fatal frame, four after, same street and checkpoint.
  'death-1': {
    417: { level: 1, checkpoint: 0, lives: 5 },
    418: { level: 1, checkpoint: 0, lives: 4 },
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
  // tapes ending-1 and ending-3 include the checkpoint byte.
  'ending-1': {
    443: { level: 1, checkpoint: 0, lives: 5 },
    444: { level: 1, checkpoint: 1, lives: 5 },
  },
  'ending-3': {
    362: { level: 3, checkpoint: 0, lives: 5 },
    363: { level: 3, checkpoint: 1, lives: 5 },
    557: { level: 3, checkpoint: 1, lives: 5 },
    558: { level: 3, checkpoint: 2, lives: 5 },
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
    772: { level: 6, lives: 5 },
    773: { level: 6, checkpoint: 1, lives: 4, health: 10 },
  },
  // Input-only run to a lost life: five lives before the fatal frame, four after; the street restarts at checkpoint 2.
  'death-10-cp2': {
    679: { level: 10, lives: 5 },
    680: { level: 10, checkpoint: 2, lives: 4, health: 10 },
  },
  // Input-only run to a lost life deep in the street (world column 174): checkpoint 1 at frame 346, checkpoint 2 at 751,
  // then five lives before the fatal frame and four after; the street restarts at checkpoint 2.
  'death-8-deep': {
    345: { level: 8, checkpoint: 0, lives: 5 },
    346: { level: 8, checkpoint: 1, lives: 5 },
    750: { level: 8, checkpoint: 1, lives: 5 },
    751: { level: 8, checkpoint: 2, lives: 5 },
    942: { level: 8, lives: 5, worldColumn: 174, health: 0 },
    943: { level: 8, checkpoint: 2, lives: 4, health: 10 },
  },
  // Input-only run to a lost life in the final fight (world column 236, past the 233 columns of the art): checkpoint 1 at
  // frame 810, checkpoint 2 at 1380, then five lives before the fatal frame and four after; the street restarts at checkpoint 2.
  'death-9-deep': {
    809: { level: 9, checkpoint: 0, lives: 5 },
    810: { level: 9, checkpoint: 1, lives: 5 },
    1379: { level: 9, checkpoint: 1, lives: 5 },
    1380: { level: 9, checkpoint: 2, lives: 5 },
    1911: { level: 9, lives: 5, worldColumn: 236, health: 0 },
    1912: { level: 9, checkpoint: 2, lives: 4, health: 10 },
  },
  bomb: {
    46: { drops: [BOMB] },
    103: { health: 5 },
  },
  victory: {
    615: { level: 2, checkpoint: 0 },
    616: { level: 2, checkpoint: 1, lives: 5 },
    1141: { level: 2, score: 2250, actors: [['player', 10]] },
    1142: { level: 3, checkpoint: 0, lives: 5, health: 10, score: 3070 },
  },
};
