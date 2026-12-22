import assert from 'node:assert/strict';
import test from 'node:test';
import { simulationSteps } from '../../dist/timing.js';
import { Facing } from '../../dist/units/facing.js';
import { liveFight } from '../adapters/live-fight.mjs';

for (const [side, preset, playerX, x] of [
  ['right', 'thug-from-right', 60, 190],
  ['left', 'thug-from-left', 260, 130],
]) {
  test(`a thug from the ${side} who stops to strike stands on both feet until he does`, async () => {
    const fight = await liveFight({
      playerX,
      facing: side === 'right' ? Facing.Right : Facing.Left,
      cast: [{ preset, x, facing: side === 'right' ? Facing.Left : Facing.Right }],
    });
    const [thug] = fight.others;
    const shown = [];

    for (let turn = 0; turn < simulationSteps(4000); turn++) {
      await fight.turn();
      fight.player.state.health = 10;
      shown.push({ image: thug.sprite()?.image, x: thug.state.x });
    }

    const thrust = shown.findIndex(({ image }) => image === 'thug/knife-thrust-bent-arm');
    const stand = shown.findIndex(({ image }) => image === 'thug/stand-knife-low');

    assert.ok(stand > 0 && thrust > stand, shown.map(({ image }) => image).join(' '));
    assert.match(shown[stand - 1].image, /walk/);
    assert.deepEqual(
      shown.slice(stand, thrust).map(({ image }) => image),
      Array(simulationSteps(111) + simulationSteps(222)).fill('thug/stand-knife-low'),
    );
    assert.equal(new Set(shown.slice(stand, thrust + 1).map((at) => at.x)).size, 1, 'he stays put');
  });
}
