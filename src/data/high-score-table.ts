import type { HighScoreEntry } from '../game/session/high-scores.js';
import { scoreFromPoints } from '../game/session/score-value.js';

/** The table a new game starts with, best score first; the last row is empty. */
export function initialHighScoreTable(): HighScoreEntry[] {
  return [
    { score: scoreFromPoints(9820), name: [18, 30, 19] },
    { score: scoreFromPoints(9780), name: [31, 36, 19] },
    { score: scoreFromPoints(8180), name: [19, 32, 24] },
    { score: scoreFromPoints(8160), name: [35, 26, 20] },
    { score: scoreFromPoints(7770), name: [37, 22, 41] },
    { score: scoreFromPoints(6070), name: [35, 18, 42] },
    { score: scoreFromPoints(6010), name: [31, 30, 19] },
    { score: scoreFromPoints(5760), name: [21, 18, 39] },
    { score: scoreFromPoints(2250), name: [19, 36, 19] },
    { score: scoreFromPoints(1730), name: [40, 26, 29] },
    { score: scoreFromPoints(0), name: [0, 0, 0] },
  ];
}
