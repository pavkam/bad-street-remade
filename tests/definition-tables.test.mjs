import assert from 'node:assert/strict';
import test from 'node:test';
import { actorFixture } from './adapters/actor-native-fixture.mjs';
import { purseThrowChancePercent } from '../dist/units/enemies/granny.js';

// The granny's reward thresholds by bonus counter / 4.
const REWARD_THRESHOLDS = [
  201, 150, 120, 100, 60, 10, 1, 111, 246, 92, 238, 92, 98, 198, 76, 93, 107, 117, 143, 0, 0, 0,
  245, 92, 107,
];

// The threshold table says "throw when the draw (0 to 199) reaches this"; the game says it as a chance.
// For every step and every one of the 200 draws the two agree, and each decision asks for one draw.
test('granny reward chances decide every draw as the threshold table does', () => {
  REWARD_THRESHOLDS.forEach((threshold, step) => {
    const percent = purseThrowChancePercent(step);

    for (let draw = 0; draw < 200; draw++) {
      const requests = [];
      const { game } = actorFixture('granny-from-right', (count) => {
        requests.push(count);

        return draw;
      });
      const actor = game.units.create(1);

      assert.equal(actor.chance(percent), draw >= threshold, `step ${step}, draw ${draw}`);
      assert.deepEqual(requests, [200]);
    }
  });
});
