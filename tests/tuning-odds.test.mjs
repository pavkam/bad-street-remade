import assert from 'node:assert/strict';
import test from 'node:test';
import { Game } from '../dist/game/game.js';
import { SpawnPreset } from './adapters/recorded/kind-numbers.mjs';

test('chance(percent) is the draw being at least 200 - 2 * percent, one draw each', () => {
  for (const percent of [0, 1, 5, 20, 25, 45, 50, 55, 75, 90, 99, 100]) {
    for (let draw = 0; draw < 200; draw++) {
      const requested = [];
      const game = new Game({
        randomInteger: (limit) => {
          requested.push(limit);

          return draw;
        },
      });

      game.playfield.spawner.clearSlots();
      game.playfield.spawner.spawn(game.slots.at(0), game.cast.spawns[SpawnPreset.Player]);
      game.playfield.spawner.spawn(
        game.slots.at(1),
        game.cast.spawns[SpawnPreset.MafiosoFromRight],
      );

      const actor = game.units.get(1);

      assert.equal(actor.chance(percent), draw >= 200 - percent * 2, `${percent} at ${draw}`);
      assert.deepEqual(requested.slice(-1), [200]);
    }
  }
});
