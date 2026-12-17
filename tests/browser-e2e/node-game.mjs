import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { decodePicture } from '../../dist/canvas-presenter.js';
import { BadstrGame } from '../../dist/game/controller.js';
import { GameParameters } from '../../dist/game/parameters.js';
import { BUNDLED_ARTWORK } from '../../dist/resources.js';
import { seededRandom } from './seeded-random.mjs';

/** What a page's canvas holds, as readFrame (page.mjs) reads it. */
export function frameOf({ width, height, pixels }) {
  return { width, height, sha256: createHash('sha256').update(pixels).digest('hex') };
}

/**
 * Plays the shipped game in Node as a page played it: the same random numbers, and each key of `keys`
 * ({ after, action, code, character }: 'press' or 'release', once `after` pictures are shown) at the same
 * place between two pictures. Ends after `count` pictures; returns them as the page shows them, and the
 * components as they are then.
 */
export async function playInNode(keys, count) {
  const ended = Symbol('the last picture');
  const random = seededRandom();
  const pictures = [];
  let tick = 0;
  let next = 0;

  const game = new BadstrGame(BUNDLED_ARTWORK, {
    randomInteger: (bound) => Math.floor(random() * bound),
    clock: {
      readTick: () => tick,
      async waitForNextTick() {
        if (pictures.length >= count) {
          throw ended;
        }

        for (; next < keys.length && keys[next].after <= pictures.length; next++) {
          const { action, code, character } = keys[next];

          if (action === 'press') {
            game.keyboard.press(code, character);
          } else {
            game.keyboard.release(code);
          }
        }

        return ++tick;
      },
    },
    speaker: {
      playTone() {},
      // The page's impact noise takes random numbers too.
      playNoise() {
        for (let pulse = 0; pulse < GameParameters.audio.impact.pulses; pulse++) {
          random();
        }
      },
      silence() {},
    },
    async waitMilliseconds() {},
    async yieldInput() {
      assert.fail('unexpected input wait');
    },
    present(picture) {
      const { width, height, pixels } = decodePicture(picture);

      pictures.push({ width, height, pixels });
    },
  });

  await assert.rejects(game.run(), (error) => error === ended);

  return { pictures, components: game.components };
}
