import { SHIPPED_PICTURES } from './adapters/shipped-panoramas.mjs';
import assert from 'node:assert/strict';
import test from 'node:test';
import { Game } from '../dist/game/game.js';
import { BrowserKeyboard } from '../dist/keyboard/browser-keyboard.js';
import { ORIGINAL_ARTWORK } from './adapters/original-artwork.mjs';
import { STAND_IN_ARTWORK, standInNumbers } from './adapters/stand-in-artwork.mjs';
import { trackHitResponse } from './adapters/recorded/dos-hit-response.mjs';
import { replayClock } from './replays/clock.mjs';

// The original's countdown (20, 5 or 10 updates) shook the frame once for any request above zero,
// and not at all for the zero a new session starts with. A request is one shake at the next frame.
function shakesOf(request, frames, soundEnabled = true) {
  const noises = [];
  const presents = [];
  const game = new Game(
    { artwork: ORIGINAL_ARTWORK },
    {
      clock: replayClock(),
      randomInteger: () => 0,
      keyboard: new BrowserKeyboard(),
      speaker: {
        playTone() {},
        playNoise: ({ milliseconds }) => noises.push(milliseconds),
        silence() {},
      },
      async waitMilliseconds() {},
      async yieldInput() {
        assert.fail('unexpected input wait');
      },
      present: () => presents.push(1),
    },
  );

  const hit = trackHitResponse(game);

  game.audio.soundEnabled = soundEnabled;

  return (async () => {
    request(game.response, hit);

    for (let frame = 0; frame < frames; frame++) {
      await game.renderFrame();
    }

    return noises.length;
  })();
}

test('a request shakes the next frame once, however many frames follow', async () => {
  assert.equal(await shakesOf((response) => response.requestShake(), 5), 1);
});

test('with the sound off a shake makes no noise', async () => {
  assert.equal(await shakesOf((response) => response.requestShake(), 3, false), 0);
});

test('two requests before a frame are one shake', async () => {
  assert.equal(
    await shakesOf((response) => {
      response.requestShake();
      response.requestShake();
    }, 3),
    1,
  );
});

test('the street edge asks once while it is held', async () => {
  assert.equal(
    await shakesOf((response) => {
      response.requestShakeAtStreetEdge();
      response.requestShakeAtStreetEdge();
    }, 3),
    1,
  );
});

test('a new session starts with no shake, though the original counter was pending at zero', async () => {
  assert.equal(await shakesOf(() => {}, 3), 0);
  assert.equal(
    await shakesOf((response, hit) => {
      assert.equal(hit.pending, true);
      assert.equal(response.shakeRequested, false);
    }, 3),
    0,
  );
});

test('the recorded countdown agrees: any count above zero shakes once at the next frame, zero never', async () => {
  for (const [count, shakes] of [
    [0, 0],
    [1, 1],
    [5, 1],
    [10, 1],
    [20, 1],
  ]) {
    assert.equal(
      await shakesOf((response, hit) => {
        hit.request(count);
      }, 4),
      shakes,
      `count ${String(count)}`,
    );
  }
});

test('a shake shows the street four rows lower under the panel for one frame, then puts it back', async () => {
  const shown = [];
  const game = new Game(
    { artwork: STAND_IN_ARTWORK },
    {
      clock: replayClock(),
      randomInteger: () => 0,
      keyboard: new BrowserKeyboard(),
      speaker: { playTone() {}, playNoise() {}, silence() {} },
      async waitMilliseconds() {},
      async yieldInput() {
        assert.fail('unexpected input wait');
      },
      present: ({ pixels }) => shown.push(standInNumbers(pixels)),
    },
  );
  const { scenery, response, screen } = game;

  scenery.enter(SHIPPED_PICTURES.get('street-1'), 0, screen.picture);
  await game.renderFrame();
  const still = shown.at(-1);
  const { width } = screen.picture;
  const street = width * 32;
  const lower = width * 4;

  shown.length = 0;
  response.requestShake();
  await game.renderFrame();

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
