import assert from 'node:assert/strict';
import test from 'node:test';
import { menu } from '../dist/lobby/menu.js';
import { stageStart } from '../dist/streets/stage-play.js';

// What the screens say of the values they show (a street, a player count, a stage number). These
// cases pin the text each one gives.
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
  const options = menu({ street: 1, players: 1 }).filter(({ top }) => top >= 40 && top < 76);

  assert.deepEqual(
    options.map(({ text }) => text),
    ['1', 'STAGE 1', '2', '1 PLAYER', '3', 'START'],
  );
  assert.deepEqual(
    options.map(({ top }) => top),
    [40, 40, 48, 48, 56, 56],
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
