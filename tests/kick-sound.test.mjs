import assert from 'node:assert/strict';
import test from 'node:test';
import { patchMs, renderPatch } from '../dist/audio/percussion.js';
import { scores } from '../dist/sounds/effects/scores.js';
import { jump, kick, leap } from '../dist/sounds/index.js';
import { simulationSteps } from '../dist/timing.js';
import { Facing } from '../dist/units/facing.js';
import { step } from '../dist/units/shared/frames.js';
import { startCast } from './adapters/play-stage.mjs';
import { unitKinds, unitSpawns } from './adapters/shipped.mjs';

// Every move that lands with a leg is heard as the same kick, which stands out over a punch.

const rms = (samples) => Math.sqrt(samples.reduce((sum, v) => sum + v * v, 0) / samples.length);
const loudness = (patch) => rms(renderPatch(patch, 48000).subarray(0, 48000 * 0.08));

test('a kick is heavier and longer than a punch', () => {
  assert.ok(loudness(scores.kick) > loudness(scores.punch) * 1.3);
  assert.ok(patchMs(scores.kick) > patchMs(scores.punch) * 2);
});

/** The sounds asked for while a thug holds still in front of one attack. */
function soundsOfAttack(street, button, distance = 48) {
  const preset = Object.keys(unitSpawns).find((key) => unitSpawns[key].role === 'thug');
  const x = 96 + distance;
  const stage = startCast({ cast: [{ preset, x }], playerX: 96, streetIndex: street - 1 });
  const { game } = stage;
  const target = game.playfield.units.present()[1];
  const pose = unitKinds.thug.poses.poses.WalkLongStride;

  target.appearAt({ x, y: target.state.y, facing: Facing.Left });
  target.beginBehavior({
    *create() {
      for (;;) {
        yield target.presentFrame(step(pose, { stop: true }));
      }
    },
  });
  stage.update(simulationSteps(167));
  const buttons = new Set(['attack', button]);
  const asked = [];

  game.keyboard.heldButtons = () => buttons;
  game.audio.play = (sound) => asked.push(sound);

  for (let count = 0; count < simulationSteps(1000); count++) {
    if (count === simulationSteps(167)) {
      buttons.clear();
    }

    stage.update();
  }

  return asked;
}

for (const [name, street, button] of [
  ['jumpKick', 5, 'up'],
  ['spinKick', 1, 'left'],
  ['turningKnee', 3, 'right'],
  ['risingLowBlow', 3, 'up'],
]) {
  test(`${name} is heard as one kick when it lands`, () => {
    assert.equal(soundsOfAttack(street, button).filter((sound) => sound === kick).length, 1);
    assert.ok(!soundsOfAttack(street, button, 140).includes(kick), 'a miss thuds into nothing');
  });
}

test('a jumping kick leaves the ground with a soft swish before the kick', () => {
  const asked = soundsOfAttack(5, 'up');

  assert.ok(asked.indexOf(leap) >= 0 && asked.indexOf(leap) < asked.indexOf(kick));
  assert.ok(!asked.includes(jump), 'the pitched jump score would ring over the kick');
});
