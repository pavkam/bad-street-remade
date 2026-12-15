import assert from 'node:assert/strict';
import test from 'node:test';
import { screenText } from '../dist/game/ui/screen-text.js';

// Where every line of every screen starts, and how many cells it covers, as authored before the
// screens were built from layout rules (column, row, cells).
const ORIGINAL_LINES = {
  menu: [
    [8, 5, 20],
    [13, 10, 2],
    [17, 10, 7],
    [13, 12, 2],
    [17, 12, 9],
    [13, 16, 2],
    [17, 16, 5],
    [8, 19, 7],
    [17, 19, 12],
    [17, 20, 15],
    [12, 21, 3],
    [17, 21, 12],
    [5, 23, 30],
    [11, 24, 19],
  ],
  keyboardControls: [
    [13, 14, 2],
    [17, 14, 11],
  ],
  joystickControls: [
    [13, 14, 2],
    [17, 14, 8],
  ],
  opponentLabel: [[13, 2, 5]],
  leader: [[32, 0, 7]],
  blankPanel: [[0, 0, 17]],
  blankPlayerTurn: [[0, 0, 7]],
  playerTurn: [[0, 0, 7]],
  stageComplete: [[12, 10, 14]],
  timeBonus: [[9, 12, 15]],
  stageStart: [[15, 10, 8]],
  highScoreTitle: [[14, 7, 11]],
  highScoreColumns: [[16, 9, 12]],
};

test('the layout rules reproduce the original column and row of every screen line', () => {
  const lines = Object.fromEntries(
    Object.entries(screenText).map(([name, layout]) => [
      name,
      layout.map(({ column, row, glyphs }) => [column, row, glyphs.length]),
    ]),
  );

  assert.deepEqual(lines, ORIGINAL_LINES);
});
