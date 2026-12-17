import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { BrowserGame } from '../dist/page/browser-game.js';
import { replay } from './replays/controller.mjs';
import { scenarios } from './replays/scenarios.mjs';

const opening = { ...scenarios.find(({ id }) => id === 'opening-1'), frames: 32 };
const draws = JSON.parse(readFileSync(new URL('./replays/random.json', import.meta.url)))[
  'opening-1'
];
const present = BrowserGame.prototype.present;

/** The first interval of the opening as the replays observe it; `onFrame` sees each stage frame. */
async function observeOpening(onFrame) {
  let draw = 0;
  let observation;

  await replay(
    opening,
    (frame, limit) => {
      const next = draws[draw++];

      assert.deepEqual(next.slice(0, 2), [frame, limit]);

      return next[2];
    },
    (interval) => {
      observation = interval;
    },
    onFrame,
  );

  return observation;
}

// The same replay left alone; each change below must show in its own channels and in no other.
const unchanged = await observeOpening();

for (const [change, different] of [
  ['even scanline', ['pixels', 'presentations']],
  ['odd scanline', ['pixels', 'presentations']],
  ['actor position', ['state', 'ownState']],
  ['late splash', ['presentations']],
]) {
  test(`the first opening interval observes ${change}`, async (t) => {
    let stageFrame = 0;
    let splash;
    let displayed = 0;

    t.mock.method(BrowserGame.prototype, 'present', function (picture) {
      let output = picture;

      displayed++;

      if (change === 'late splash') {
        if (displayed === 1) {
          splash = { ...picture, pixels: picture.pixels.slice() };

          return;
        }

        if (displayed === 2) {
          present.call(this, splash);
        }
      }

      if (stageFrame === 1 && ['even scanline', 'odd scanline'].includes(change)) {
        output = { ...picture, pixels: picture.pixels.slice() };

        // The first pixel of the first or second line of the picture.
        output.pixels[change === 'even scanline' ? 0 : 320] ^= 3;
      }

      present.call(this, output);
    });
    const observation = await observeOpening((frame, { slots }) => {
      stageFrame = frame;

      if (change === 'actor position' && frame === opening.frames) {
        slots.player.x++;
      }
    });

    for (const [channel, value] of Object.entries(unchanged)) {
      if (different.includes(channel)) {
        assert.notEqual(observation[channel], value, channel);
      } else {
        assert.equal(observation[channel], value, channel);
      }
    }
  });
}
