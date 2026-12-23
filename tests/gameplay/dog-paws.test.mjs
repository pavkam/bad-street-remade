import assert from 'node:assert/strict';
import test from 'node:test';
import { Facing } from '../../dist/units/facing.js';
import { dogClaws, dogLeap, dogPaws } from '../../dist/sounds/index.js';
import { liveFight } from '../adapters/live-fight.mjs';
import { unitKinds } from '../adapters/shipped.mjs';

const { poses } = unitKinds.bulldog.poses;
const STREET = 0;

/** Each turn of a dog's trot: his height over the street, the drawing shown and what is asked of the sound. */
async function trot(t, x, turns = 36) {
  const fight = await liveFight({
    streetIndex: STREET,
    playerX: 250,
    facing: Facing.Left,
    cast: [{ preset: 'bulldog', x, facing: Facing.Right, move: (dog) => dog.approach() }],
  });
  const [dog] = fight.others;
  const ground = dog.state.y;
  const play = t.mock.method(fight.game.audio, 'play');
  const shown = [];

  for (let turn = 0; turn < turns; turn++) {
    const before = play.mock.callCount();

    await fight.turn();
    shown.push({
      up: Math.abs(dog.state.y - ground),
      tucked: dog.state.shownPose === poses.HopUpright,
      inView: dog.isInView(),
      asked: play.mock.calls.slice(before).map(({ arguments: [cue] }) => cue),
    });
  }

  return shown;
}

test('his claws are heard as he leaves the pavement and his paws as he is back on it', async (t) => {
  const shown = await trot(t, 40);
  const heard = shown.flatMap(({ asked }) => asked).filter((cue) => cue !== dogLeap);

  assert.ok(heard.length >= 6, `${heard.length} steps`);
  // Turn about, so no sample is heard twice running.
  assert.ok(heard.every((cue, index) => cue === (index % 2 ? dogPaws : dogClaws)));

  for (const [turn, { asked, tucked }] of shown.entries()) {
    const before = shown[turn - 1]?.tucked ?? false;

    assert.equal(asked.includes(dogClaws), tucked && !before, `off the street in turn ${turn}`);
    assert.equal(asked.includes(dogPaws), !tucked && before, `back on it in turn ${turn}`);
  }
});

test('a dog out of view makes no sound', async (t) => {
  const shown = await trot(t, 480);

  assert.ok(shown.some(({ inView }) => !inView));
  assert.ok(shown.some(({ inView }) => inView));
  assert.ok(shown.every(({ inView, asked }) => inView || asked.length === 0));
});
