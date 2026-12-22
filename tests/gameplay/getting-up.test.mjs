import assert from 'node:assert/strict';
import test from 'node:test';
import { simulationSteps } from '../../dist/timing.js';
import { Facing } from '../../dist/units/facing.js';
import { hit } from '../../dist/units/hit.js';
import { Impact } from '../../dist/units/impact.js';
import { liveFight } from '../adapters/live-fight.mjs';

/** Knock an enemy off his feet and give the drawings from then until he does something else. */
async function knockedOver(preset, health) {
  const fight = await liveFight({
    playerX: 60,
    facing: Facing.Right,
    cast: [{ preset, x: 170, facing: Facing.Left }],
  });
  const [victim] = fight.others;
  const drawings = [];

  victim.state.health = health;
  victim.receiveHit(fight.player, hit(Impact.Knockback, { height: 32, near: 0, far: 32 }));

  for (let turn = 0; turn < simulationSteps(1500) && !victim.removed; turn++) {
    await fight.turn();

    if (!victim.removed) {
      drawings.push(victim.sprite()?.image);
    }
  }

  return drawings;
}

for (const preset of ['thug-from-right', 'granny-from-right', 'dribbler', 'gorilla', 'bruiser']) {
  const kind = preset.replace(/-from.*/, '');

  test(`a ${kind} knocked over is seen getting up, once, after lying down`, async () => {
    const drawings = await knockedOver(preset, 4);
    const rise = drawings.indexOf(`${kind}/getting-up`);

    assert.ok(rise > 0, drawings.join(' '));
    assert.match(drawings[rise - 1], /knockdown/);
    assert.equal(drawings.filter((image) => image === `${kind}/getting-up`).length, 2);
    assert.doesNotMatch(drawings[rise + 2], /knockdown/);
  });
}

test('one knocked over for good does not start to get up', async () => {
  const drawings = await knockedOver('thug-from-right', 0);

  assert.ok(drawings.includes('thug/knockdown-face-down'));
  assert.ok(!drawings.includes('thug/getting-up'), drawings.join(' '));
});

test('the player pushes himself up before he stands again', async () => {
  const fight = await liveFight({
    playerX: 150,
    facing: Facing.Right,
    cast: [{ preset: 'bruiser', x: 206, facing: Facing.Left, move: (bruiser) => bruiser.bump() }],
  });
  const drawings = [];

  while (drawings.at(-1) !== 'player/fighting-stance' || !drawings.includes('player/duck-low')) {
    await fight.turn();
    drawings.push(fight.player.sprite()?.image);

    if (drawings.at(-1) === 'player/knockdown-face-down') {
      fight.others[0].state.x = 400;
    }

    assert.ok(drawings.length < 100, drawings.join(' '));
  }

  const rise = drawings.indexOf('player/duck-low');

  assert.equal(drawings[rise - 1], 'player/knockdown-face-down');
  assert.equal(drawings[rise + 1], 'player/duck-low');
  assert.equal(drawings[rise + 2], 'player/fighting-stance');
});
