import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { BrowserGame } from '../dist/game.js';
import { replay } from './replays/controller.mjs';
import { scenarios } from './replays/scenarios.mjs';

const opening = { ...scenarios.find(({ id }) => id === 'opening-1'), frames: 32 };
const fixture = (name) =>
  JSON.parse(readFileSync(new URL(`./replays/${name}.json`, import.meta.url)));
const expected = fixture('observations').records['opening-1/cga'].intervals[0];
const draws = fixture('random')['opening-1'];
const present = BrowserGame.prototype.present;

for (const [change, different] of [
  ['even scanline', ['pixels', 'presentations']],
  ['odd scanline', ['pixels', 'presentations']],
  ['actor position', ['state']],
  ['late splash', ['presentations']],
]) {
  test(`the first CGA opening interval observes ${change}`, async (t) => {
    let stageFrame = 0;
    let splash;
    let displayed = 0;
    let draw = 0;

    t.mock.method(BrowserGame.prototype, 'present', function (video, mode) {
      let output = video;

      displayed++;

      if (change === 'late splash') {
        if (displayed === 1) {
          splash = { video: video.slice(), mode };

          return;
        }

        if (displayed === 2) {
          present.call(this, splash.video, splash.mode);
        }
      }

      if (stageFrame === 1 && ['even scanline', 'odd scanline'].includes(change)) {
        output = video.slice();

        // The first pixel of the first or second line of the picture.
        output[change === 'even scanline' ? 0 : 320] ^= 3;
      }

      present.call(this, output, mode);
    });
    let observation;

    await replay(
      opening,
      'cga',
      (frame, limit) => {
        const next = draws[draw++];

        assert.deepEqual(next.slice(0, 2), [frame, limit]);

        return next[2];
      },
      (interval) => {
        observation = interval;
      },
      (frame, { entities }) => {
        stageFrame = frame;

        if (change === 'actor position' && frame === opening.frames) {
          entities.items[entities.playerEntitySlot].x++;
        }
      },
    );

    for (const [channel, value] of Object.entries(expected)) {
      if (different.includes(channel)) {
        assert.notEqual(observation[channel], value, channel);
      } else {
        assert.equal(observation[channel], value, channel);
      }
    }
  });
}
