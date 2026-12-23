import { font } from './adapters/node-font.mjs';
import { bringIn, showPanorama } from './adapters/street-units.mjs';
import { SHIPPED_PICTURES } from './adapters/shipped-panoramas.mjs';
import assert from 'node:assert/strict';
import test from 'node:test';
import { game as createGame } from '../dist/game/game.js';
import { PREFILL_COLUMNS } from '../dist/geometry.js';
import artwork from '../dist/compiled-artwork.js';
import { STAND_IN_DISPLAY, standInNumbers } from './adapters/stand-in-artwork.mjs';
import { ScriptedClock } from '../dist/testing/scripted-clock.js';
import { surface } from '../dist/rendering/surface.js';
import { simulationSteps } from '../dist/timing.js';
import { unitPoses } from '../dist/units/families.js';

// A shake countdown (20, 5 or 10 updates) shook the frame once for any request above zero,
// and not at all for the zero a new session starts with. A request is one shake at the next frame.
function shakesOf(request, frames, soundEnabled = true) {
  const noises = [];
  const presents = [];
  const game = createGame({
    artwork,
    font,
    clock: new ScriptedClock(),
    randomInteger: () => 0,
    speaker: {
      playTones() {},
      playNoise: ({ milliseconds }) => noises.push(milliseconds),
      silence() {},
    },
    renderer: { render: () => presents.push(1) },
  });

  if (!soundEnabled) {
    game.audio.toggleSound();
  }

  return (async () => {
    request(game.playfield.camera);

    for (let frame = 0; frame < frames; frame++) {
      await game.playfield.step();
    }

    return noises.length;
  })();
}

test('a request shakes the next frame once, however many frames follow', async () => {
  assert.equal(await shakesOf((camera) => camera.requestShake(), 5), 1);
});

test('with the sound off a shake makes no noise', async () => {
  assert.equal(await shakesOf((camera) => camera.requestShake(), 3, false), 0);
});

test('two requests before a frame are one shake', async () => {
  assert.equal(
    await shakesOf((camera) => {
      camera.requestShake();
      camera.requestShake();
    }, 3),
    1,
  );
});

test('the street edge asks once while it is held', async () => {
  assert.equal(
    await shakesOf((camera) => {
      camera.requestShakeAtStreetEdge();
      camera.requestShakeAtStreetEdge();
    }, 3),
    1,
  );
});

test('a new session starts with no shake', async () => {
  assert.equal(await shakesOf(() => {}, 3), 0);
  assert.equal(
    await shakesOf((camera) => {
      assert.equal(camera.shakeRequested, false);
    }, 3),
    0,
  );
});

test('a shake shows the street four rows lower under the panel for one frame, then puts it back', async () => {
  const shown = [];
  const game = createGame({
    ...STAND_IN_DISPLAY,
    clock: new ScriptedClock(),
    randomInteger: () => 0,
    renderer: { render: ({ pixels }) => shown.push(standInNumbers(pixels)) },
  });
  const {
    screen,
    playfield: { camera },
  } = game;

  showPanorama(game, SHIPPED_PICTURES.get('pizza-block'));
  // At rest the camera looks at what lies before the street's first column, which is plain ground, and
  // nobody is in the street: a shift of that shows nothing. Here the screen is full of the street.
  camera.worldColumn = PREFILL_COLUMNS;
  await game.playfield.step();
  const still = shown.at(-1);
  const { width } = screen;
  const street = width * 32;
  const lower = width * 4;

  shown.length = 0;
  camera.requestShake();
  await game.playfield.step();

  const shaken = shown.filter((pixels) => !Buffer.from(pixels).equals(still));

  assert.equal(shaken.length, 1);
  assert.deepEqual(shaken[0].subarray(0, street), still.subarray(0, street), 'the panel stays');
  assert.deepEqual(
    shaken[0].subarray(street + lower),
    still.subarray(street, still.length - lower),
    'the street is lower',
  );
  assert.deepEqual(shown.at(-1), still, 'and back');
});

test('shaking every street reveals four rows of its own scenery behind the fixed HUD', async () => {
  const game = createGame({ artwork, font });
  const { camera } = game.playfield;
  const { width } = game.screen;
  const panel = 32 * width;

  for (const [name, panorama] of SHIPPED_PICTURES) {
    showPanorama(game, panorama);
    camera.worldColumn = PREFILL_COLUMNS;
    const still = game.drawFrame().pixels.slice();

    camera.requestShake();
    await camera.shake(async () => {
      const { pixels } = game.drawFrame();

      assert.deepEqual(pixels.subarray(0, panel), still.subarray(0, panel), name);

      for (let y = 32; y < 36; y++) {
        const source = (y - 4) * panorama.width;

        assert.deepEqual(
          pixels.subarray(y * width, (y + 1) * width),
          panorama.pixels.subarray(source, source + width),
          `${name} row ${y} comes from behind the HUD`,
        );
      }
    });
    assert.deepEqual(game.drawFrame().pixels, still, name);
  }
});

test('a jump pans the scenery and a grounded opponent together under a fixed HUD', () => {
  for (const scale of [1, 2]) {
    const game = createGame({ artwork, font });
    const { camera } = game.playfield;
    const target = surface({ width: 320 * scale, height: 200 * scale });
    const panorama = game.playfield.street.panorama;

    showPanorama(game, panorama);
    camera.worldColumn = PREFILL_COLUMNS;
    const granny = bringIn(game, 'granny-from-right', { at: 160 });

    granny.state.shownPose = unitPoses.granny.poses.WalkLongStride;
    // Hold the first drawing through the pan so only camera motion changes the pixels.
    granny.state.shownFrame.framesLeft = simulationSteps(333);
    const draw = (progress, time) => {
      game.playfield.draw(target, undefined, progress, time);
      game.hud.draw(target);

      return target.pixels.slice();
    };

    const grounded = draw(1, 0);
    const line = target.width * scale;
    const panel = 32 * line;

    camera.followPlayer(100, 24);

    for (const [progress, rows] of [
      [0.5, 6],
      [1, 12],
    ]) {
      const pixels = draw(progress, 56);
      const offset = rows * line;

      assert.deepEqual(pixels.subarray(0, panel), grounded.subarray(0, panel));
      assert.deepEqual(pixels.subarray(panel + offset), grounded.subarray(panel, -offset));
      assert.notDeepEqual(
        pixels.subarray(panel, panel + offset),
        grounded.subarray(panel, panel + offset),
      );
    }

    camera.followPlayer(100);
    assert.deepEqual(draw(1, 112), grounded);
  }
});
