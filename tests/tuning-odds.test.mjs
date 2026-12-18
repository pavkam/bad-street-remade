import assert from 'node:assert/strict';
import test from 'node:test';
import { game as createGame } from '../dist/game/game.js';
import { bringIn } from './adapters/street-units.mjs';

test('chance(percent) is the draw being at least 200 - 2 * percent, one draw each', () => {
  for (const percent of [0, 1, 5, 20, 25, 45, 50, 55, 75, 90, 99, 100]) {
    for (let draw = 0; draw < 200; draw++) {
      const requested = [];
      const game = createGame({
        randomInteger: (limit) => {
          requested.push(limit);

          return draw;
        },
      });

      bringIn(game, 'player');
      const actor = bringIn(game, 'mafioso-from-right');

      assert.equal(actor.chance(percent), draw >= 200 - percent * 2, `${percent} at ${draw}`);
      assert.deepEqual(requested.slice(-1), [200]);
    }
  }
});
