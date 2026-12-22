import assert from 'node:assert/strict';
import test from 'node:test';
import { capture } from '../../tools/motion/capture.mjs';
import { simulationSteps } from '../../dist/timing.js';
import { SpawnBehavior } from '../../dist/units/action.js';
import { Facing } from '../../dist/units/facing.js';
import { liveFight } from '../adapters/live-fight.mjs';

/** One breath, in and out. */
const BREATH_MS = 960;

/** The motion capture looks at a unit this often. */
const SAMPLE_MS = 10;

/** The part of the picture a thug at 250 stands in, as shares of its width and height. */
const WAITING = { left: 0.64, right: 0.89, top: 0.475, bottom: 0.95 };

test('a thug with his blade up breathes in and out once a breath, facing either way', () => {
  const drawing = 'stand-blade-up';
  const { clips } = capture({ unit: 'thug', poses: ['StandBladeUp'], hold: 2 * BREATH_MS });

  assert.deepEqual(
    clips.map(({ direction }) => direction),
    ['right', 'left'],
  );

  for (const { direction, frames } of clips) {
    const changes = [];

    for (const { image, ms } of frames) {
      const name = image.split('/').at(-1);

      if (changes.at(-1)?.name !== name) {
        changes.push({ name, ms });
      }
    }

    assert.deepEqual(
      changes.slice(0, 4).map(({ name }) => name),
      [drawing, `${drawing}-breath`, drawing, `${drawing}-breath`],
      direction,
    );

    // Each drawing comes with the first sample after its half of the breath has begun.
    for (const [half, { ms }] of changes.entries()) {
      const late = ms - (half * BREATH_MS) / 2;

      assert.ok(late >= 0 && late < SAMPLE_MS, `${direction}: change ${half} at ${ms} ms`);
    }
  }
});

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

test('a thug waiting with his blade up goes on breathing while he looks out for the player', async () => {
  const fight = await liveFight({
    streetIndex: 7,
    playerX: 40,
    facing: Facing.Right,
    cast: [
      {
        preset: 'thug-from-right',
        behavior: SpawnBehavior.MarginApproach,
        x: 250,
        facing: Facing.Left,
      },
    ],
  });
  const [thug] = fight.others;
  const runs = [];
  let last;

  for (let turn = 0; turn < simulationSteps(3 * BREATH_MS); turn++) {
    await fight.turn();
    assert.equal(thug.sprite()?.image, 'thug/stand-blade-up');

    const picture = pictureOf(fight.game.drawFrame(), WAITING);

    if (picture === last) {
      runs[runs.length - 1]++;
    } else {
      runs.push(1);
      last = picture;
    }
  }

  // He looks for the player every 222 ms; the breath is not started again each time.
  const half = simulationSteps(BREATH_MS / 2);

  assert.ok(runs.length >= 6, runs.join(' '));
  assert.ok(
    runs.slice(1, -1).every((turns) => Math.abs(turns - half) <= 1),
    runs.join(' '),
  );
});

/** A number that changes when that part of the frame does. */
function pictureOf(frame, { left, right, top, bottom }) {
  const { width, height } = frame;
  const bytes = frame.rgbaBytes();
  let sum = 0;

  for (let y = Math.round(top * height); y < Math.round(bottom * height); y++) {
    for (let x = Math.round(left * width); x < Math.round(right * width); x++) {
      const at = (y * width + x) * 4;

      sum = (sum * 31 + bytes[at] + bytes[at + 1] * 3 + bytes[at + 2] * 7) >>> 0;
    }
  }

  return sum;
}
