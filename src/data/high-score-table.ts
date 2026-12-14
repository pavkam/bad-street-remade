import type { HighScoreEntry } from '../game/session/high-scores.js';
import { scoreFromPoints } from '../game/session/score-value.js';

/** The table a new game starts with, best score first; the last row is empty. */
export function initialHighScoreTable(): HighScoreEntry[] {
  return [
    { score: scoreFromPoints(9820), name: 'AMB' },
    { score: scoreFromPoints(9780), name: 'NSB' },
    { score: scoreFromPoints(8180), name: 'BOG' },
    { score: scoreFromPoints(8160), name: 'RIC' },
    { score: scoreFromPoints(7770), name: 'TEX' },
    { score: scoreFromPoints(6070), name: 'RAY' },
    { score: scoreFromPoints(6010), name: 'NMB' },
    { score: scoreFromPoints(5760), name: 'DAV' },
    { score: scoreFromPoints(2250), name: 'BSB' },
    { score: scoreFromPoints(1730), name: 'WIL' },
    { score: scoreFromPoints(0), name: '   ' },
  ];
}
