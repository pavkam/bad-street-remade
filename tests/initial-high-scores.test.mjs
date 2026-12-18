import assert from 'node:assert/strict';
import test from 'node:test';
import { game as createGame } from '../dist/game/game.js';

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
];

test('a new game starts with the shipped high-score table, best first', () => {
  const { rows } = createGame().highScores;

  assert.deepEqual(
    rows,
    EXPECTED.map(([name, points]) => ({ name, score: points })),
  );
  assert.deepEqual(Object.keys(rows[0]), ['score', 'name']);
});

test('the starting table has ten ranks', () => {
  assert.equal(createGame().highScores.rows.length, 10);
});
