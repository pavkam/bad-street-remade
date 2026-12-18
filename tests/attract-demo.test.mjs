import { maskOf } from './adapters/buttons.mjs';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { game as createGame } from '../dist/game/game.js';
import { playDemo } from './replays/attract-demo.mjs';

const reference = JSON.parse(
  readFileSync(new URL('./fixtures/attract-demo.json', import.meta.url)),
);

// The random source returns draws 0 through 15 in order.
// These runs count the selection poll itself. Consecutive identical moves still draw again.
test('the attract player holds each choice for its measured number of input polls', () => {
  let draws = 0;
  const game = createGame({
    randomInteger: (limit) => {
      assert.equal(limit, 16);

      return draws++ % limit;
    },
  });
  const choices = [
    [8, 7],
    [8, 7],
    [8, 7],
    [4, 6],
    [1, 1],
    [9, 1],
    [2, 6],
    [17, 1],
    [17, 1],
    [17, 1],
    [17, 1],
    [24, 1],
    [24, 1],
    [20, 1],
    [20, 1],
    [20, 1],
  ];

  for (const [index, [buttons, polls]] of choices.entries()) {
    for (let poll = 0; poll < polls; poll++) {
      assert.equal(
        maskOf(game.demoPlayer.readButtons()),
        buttons,
        `choice ${index}, poll ${poll + 1}`,
      );
      assert.equal(draws, index + 1);
    }
  }

  let freshDraws = 0;
  const fresh = createGame({
    randomInteger: () => {
      freshDraws++;

      return 0;
    },
  });

  fresh.demoPlayer.readButtons();
  assert.equal(freshDraws, 1, 'a new game draws its own move at once');
});

// The baseline (tools/baseline/write-baseline.mjs) of each run: the same controls and draws.
for (const cause of ['timeout', 'key', 'fire']) {
  test(`idle menu runs the attract demo until ${cause}`, async () => {
    assert.deepEqual(await playDemo(cause), reference[cause]);
  });
}
