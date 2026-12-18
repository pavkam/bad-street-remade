import { font } from '../adapters/node-font.mjs';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { rgbaBytes } from '../../dist/rendering/index.js';
import { game as createGame } from '../../dist/game/game.js';
import artwork from '../../dist/page/compiled-artwork.js';
import { impact } from '../../dist/sounds/impact.js';
import { testHost } from '../../dist/testing/test-host.js';
import { seededRandom } from './seeded-random.mjs';

/** What a page's canvas holds, as readFrame (page.mjs) reads it. */
export function frameOf({ width, height, pixels }) {
  return { width, height, sha256: createHash('sha256').update(pixels).digest('hex') };
}

/**
 * Plays the shipped game in Node as a page played it: the same random numbers, and each key of `keys`
 * ({ after, action, code, character }: 'press' or 'release', once `after` pictures are shown) at the same
 * place between two pictures. Ends after `count` pictures; returns them as the page shows them, and the
 * game as it is then.
 */
export async function playInNode(keys, count) {
  const ended = Symbol('the last picture');
  const random = seededRandom();
  const pictures = [];
  let next = 0;

  const host = testHost({
    randomInteger: (bound) => Math.floor(random() * bound),
    presentationBudget: Number.MAX_SAFE_INTEGER,
    onWait: () => {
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
    },
    // The page's impact noise takes random numbers too.
    onNoise: () => {
      for (let pulse = 0; pulse < impact.pulses; pulse++) {
        random();
      }
    },
    onPicture: (picture) => {
      // A recording outlives the next draw into the same picture.
      const { width, height } = picture;

      pictures.push({ width, height, pixels: rgbaBytes(picture).slice() });
    },
  });
  const game = createGame({ artwork, font }, host.environment);

  await assert.rejects(game.run(), (error) => error === ended);

  return { pictures, game };
}
