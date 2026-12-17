import assert from 'node:assert/strict';
import test from 'node:test';
import { fontTiles } from '../dist/rendering/font.js';
import { CLOCK_PLACE } from '../dist/hud/clock.js';
import { PANELS } from '../dist/hud/player-panel.js';
import { GAUGE_PLACES } from '../dist/hud/stamina-gauges.js';

// Every place and dirty rectangle of the status panel, as authored before the layout was built from
// the panel rules (tests/hud-layout.test.mjs pins the frames they draw). Places are a column and a
// row; the pin first held them as cell numbers (row * 40 + column), converted by script.
const ORIGINAL = {
  hudLayout: {
    labels: [
      { at: { column: 14, row: 0 }, glyphs: [37, 26, 30, 22] },
      { at: { column: 12, row: 1 }, glyphs: [33, 29, 18, 42, 22, 35] },
    ],
    timer: {
      at: { column: 19, row: 0 },
      digits: 3,
    },
    stamina: { player: { column: 19, row: 1 }, opponent: { column: 19, row: 2 }, segments: 10 },
    opponentLabel: { column: 13, row: 2 },
  },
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
  // The layout holds the labels' texts; the pin holds their glyph numbers.
  const layout = {
    labels: [CLOCK_PLACE.label, GAUGE_PLACES.playerLabel].map(({ at, text }) => ({
      at,
      glyphs: fontTiles(text),
    })),
    timer: { at: CLOCK_PLACE.at, digits: CLOCK_PLACE.digits },
    stamina: {
      player: GAUGE_PLACES.player,
      opponent: GAUGE_PLACES.opponent,
      segments: GAUGE_PLACES.segments,
    },
    opponentLabel: GAUGE_PLACES.opponentLabel.at,
  };

  assert.deepEqual(JSON.parse(JSON.stringify({ hudLayout: layout, panels: PANELS })), ORIGINAL);
});
