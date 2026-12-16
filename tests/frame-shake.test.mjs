import assert from 'node:assert/strict';
import test from 'node:test';
import { BadstrGame } from '../dist/game/controller.js';
import { BUNDLED_ARTWORK } from '../dist/resources.js';
import { trackHitResponse } from './adapters/recorded/dos-hit-response.mjs';
import { replayClock } from './replays/clock.mjs';

// The original's countdown (20, 5 or 10 updates) shook the frame once for any request above zero,
// and not at all for the zero a new session starts with. A request is one shake at the next frame.
function shakesOf(request, frames, soundEnabled = true) {
  const noises = [];
  const presents = [];
  const game = new BadstrGame(BUNDLED_ARTWORK, {
    clock: replayClock(),
    randomInteger: () => 0,
    speaker: { playTone() {}, playNoise: (ms) => noises.push(ms), silence() {} },
    async waitMilliseconds() {},
    async yieldInput() {
      assert.fail('unexpected input wait');
    },
    present: () => presents.push(1),
  });

  const hit = trackHitResponse(game.components);

  game.components.audio.soundEnabled = soundEnabled;

  return (async () => {
    request(game.components.renderer.response, hit);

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
