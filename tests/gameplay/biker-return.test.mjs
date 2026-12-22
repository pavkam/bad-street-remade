import assert from 'node:assert/strict';
import test from 'node:test';
import { simulationSteps } from '../../dist/timing.js';
import { Facing } from '../../dist/units/facing.js';
import { liveFight } from '../adapters/live-fight.mjs';

test('after he has run the player down, the biker gives him time to stand before he is back', async () => {
  for (const playerX of [80, 120, 160, 200, 240]) {
    const fight = await liveFight({
      streetIndex: 9,
      playerX,
      facing: Facing.Right,
      cast: [{ preset: 'biker', x: 400, facing: Facing.Right }],
    });
    const { player } = fight;
    let hits = 0;
    let standing = 0;

    for (let turn = 0; hits < 2; turn++) {
      const struck = (await fight.turn()).some(({ landed }) => landed);

      player.state.health = 10;
      hits += struck ? 1 : 0;

      if (hits === 1 && !struck && player.sprite()?.image === 'player/fighting-stance') {
        standing++;
      }

      assert.ok(turn < 150, 'he comes back');
    }

    assert.ok(standing >= simulationSteps(300), `${standing} turns on his feet at ${playerX}`);
  }
});
