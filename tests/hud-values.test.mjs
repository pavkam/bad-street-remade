import assert from 'node:assert/strict';
import test from 'node:test';
import { hudInk, hudLayout, playerPanel } from '../dist/game/ui/hud-layout.js';

// Every cell index and dirty rectangle of the status panel, as authored before the layout was
// built from the panel rules (tests/hud-layout.test.mjs pins the frames they draw).
const ORIGINAL = {
  hudLayout: {
    playerOne: {
      turn: 3,
      score: 41,
      stageOnes: 49,
      livesRight: 87,
    },
    playerTwo: {
      turn: 32,
      score: 70,
      stageOnes: 78,
      livesRight: 116,
    },
    unassignedIndicator: 195,
    panel: {
      left: 0,
      right: 160,
      top: 0,
      bottom: 24,
    },
    panelCells: 120,
    labels: [
      {
        at: 14,
        glyphs: [37, 26, 30, 22],
      },
      {
        at: 52,
        glyphs: [33, 29, 18, 42, 22, 35],
      },
    ],
    timer: {
      at: 19,
      digits: 3,
      resetColorCells: 8,
      updatesBetweenFlashes: 3,
      dirty: {
        left: 76,
        right: 88,
        top: 0,
        bottom: 8,
      },
    },
    stamina: {
      player: 59,
      opponent: 99,
      segments: 10,
    },
    opponentLabel: 93,
    timeBonusDigits: {
      at: 505,
      dirty: {
        left: 100,
        right: 112,
        top: 96,
        bottom: 104,
      },
    },
    menuBlankInkRows: {
      from: 200,
      to: 280,
    },
    singlePlayerBlank: 110,
    livesRedraw: [
      {
        left: 8,
        right: 32,
        top: 16,
        bottom: 24,
      },
      {
        left: 128,
        right: 148,
        top: 16,
        bottom: 24,
      },
    ],
  },
  hudInk: {
    blank: 1,
    text: 7,
    depleted: 10,
    filled: 13,
  },
  p1: {
    turn: 3,
    score: 41,
    stageOnes: 49,
    livesRight: 87,
  },
  p2: {
    turn: 32,
    score: 70,
    stageOnes: 78,
    livesRight: 116,
  },
  p3: null,
};

test('the panel rules reproduce every original HUD cell and rectangle', () => {
  assert.deepEqual(JSON.parse(JSON.stringify({ hudLayout, hudInk })), {
    hudLayout: ORIGINAL.hudLayout,
    hudInk: ORIGINAL.hudInk,
  });
  assert.deepEqual(playerPanel(1), ORIGINAL.p1);
  assert.deepEqual(playerPanel(2), ORIGINAL.p2);
  assert.equal(playerPanel(3), ORIGINAL.p3 ?? undefined);
});
