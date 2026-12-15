import assert from 'node:assert/strict';
import test from 'node:test';
import { GameComponents } from '../dist/game/components.js';
import { scoreFromPoints } from '../dist/game/session/score-value.js';

// The table a new game starts with, as stored before it moved into session/high-scores.ts.
const EXPECTED = [
  ['AMB', 9820],
  ['NSB', 9780],
  ['BOG', 8180],
  ['RIC', 8160],
  ['TEX', 7770],
  ['RAY', 6070],
  ['NMB', 6010],
  ['DAV', 5760],
  ['BSB', 2250],
  ['WIL', 1730],
  ['   ', 0],
];

test('a new game starts with the original high-score table, best first, ending in an empty row', () => {
  const { entries } = new GameComponents().highScores;

  assert.deepEqual(
    entries,
    EXPECTED.map(([name, points]) => ({ name, score: scoreFromPoints(points) })),
  );
  assert.deepEqual(Object.keys(entries[0]), ['score', 'name']);
});
