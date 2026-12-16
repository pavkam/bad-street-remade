import assert from 'node:assert/strict';
import test from 'node:test';
import { hudInk, hudLayout, PANELS } from '../dist/game/ui/hud-layout.js';

// Every place and dirty rectangle of the status panel, as authored before the layout was built from
// the panel rules (tests/hud-layout.test.mjs pins the frames they draw). Places are a column and a
// row; the pin first held them as cell numbers (row * 40 + column), converted by script.
const ORIGINAL = {
  hudLayout: {
    unassignedIndicator: { column: 35, row: 4 },
    panel: { left: 0, right: 160, top: 0, bottom: 24 },
    labels: [
      { at: { column: 14, row: 0 }, glyphs: [37, 26, 30, 22] },
      { at: { column: 12, row: 1 }, glyphs: [33, 29, 18, 42, 22, 35] },
    ],
    timer: {
      at: { column: 19, row: 0 },
      digits: 3,
      dirty: { left: 76, right: 88, top: 0, bottom: 8 },
    },
    stamina: { player: { column: 19, row: 1 }, opponent: { column: 19, row: 2 }, segments: 10 },
    opponentLabel: { column: 13, row: 2 },
    timeBonusDigits: {
      at: { column: 25, row: 12 },
      dirty: { left: 100, right: 112, top: 96, bottom: 104 },
    },
  },
  hudInk: { blank: 1, text: 7 },
  panels: {
    first: {
      turn: { column: 3, row: 0 },
      score: { column: 1, row: 1 },
      stageOnes: { column: 9, row: 1 },
      livesRight: { column: 7, row: 2 },
    },
    second: {
      turn: { column: 32, row: 0 },
      score: { column: 30, row: 1 },
      stageOnes: { column: 38, row: 1 },
      livesRight: { column: 36, row: 2 },
    },
  },
};

test('the panel rules reproduce every original HUD place and rectangle', () => {
  assert.deepEqual(JSON.parse(JSON.stringify({ hudLayout, hudInk, panels: PANELS })), ORIGINAL);
});
