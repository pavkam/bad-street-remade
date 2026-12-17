import assert from 'node:assert/strict';
import test from 'node:test';
import { menu } from '../dist/lobby/menu.js';
import { inCells } from './adapters/recorded/text-cells.mjs';
import { stageStart } from '../dist/streets/stage-play.js';

// What the screens say of the values they show (a street, a player count, a stage number). These
// cases pin the text against the stored-character arithmetic of the original (digits start at ASCII 48).
const textOf = (lines, text) => lines.find((line) => line.text.includes(text))?.text;

test('menu text shows the street, the player count and the plural S', () => {
  for (const street of [1, 2, 8]) {
    for (const players of [1, 2]) {
      const lines = menu({ street, players });

      assert.equal(textOf(lines, 'STAGE'), `STAGE ${String(street)}`);
      assert.equal(textOf(lines, 'PLAYER'), `${String(players)} PLAYER${players === 1 ? '' : 'S'}`);
    }
  }
});

test('the menu offers a street, the players and START, numbered from one', () => {
  const options = menu({ street: 1, players: 1 })
    .map(inCells)
    .filter(({ row }) => row >= 10 && row < 19);

  // An approved departure: the original had KEYBOARD or JOYSTICK on 3 and START on 4.
  assert.deepEqual(
    options.map(({ column, row, text }) => [column, row, text]),
    [
      [13, 10, '1'],
      [17, 10, 'STAGE 1'],
      [13, 12, '2'],
      [17, 12, '1 PLAYER'],
      [13, 14, '3'],
      [17, 14, 'START'],
    ],
  );
});

test('stage start label blanks a zero tens digit', () => {
  for (const stage of [0, 5, 10, 42, 99]) {
    assert.equal(
      stageStart(stage)[0].text,
      `STAGE ${stage < 10 ? ' ' : String(Math.floor(stage / 10))}${String(stage % 10)}`,
    );
  }
});
