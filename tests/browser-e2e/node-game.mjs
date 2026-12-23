import { STEP_MS } from '../../dist/timing.js';
import { font } from '../adapters/node-font.mjs';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { game as createGame } from '../../dist/game/game.js';
import { LONG_STREETS } from '../../dist/streets/long-streets.js';
import artwork from '../../dist/compiled-artwork.js';
import { cosmeticRandom } from '../../dist/playfield/chatter.js';
import { streetShake } from '../../dist/sounds/street-shake.js';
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
export async function playInNode(keys, count, resolution, refreshTimes = {}) {
  const ended = Symbol('the last picture');
  const random = seededRandom();
  const pictures = [];
  let next = 0;
  let waits = 0;

  const host = testHost({
    randomInteger: (bound) => Math.floor(random() * bound),
    // The page starts its small talk from its clock, which openGame holds still at this time.
    chatterInteger: cosmeticRandom(new Date('2000-01-01T13:00:00Z').getTime()),
    presentationBudget: Number.MAX_SAFE_INTEGER,
    onWait: () => {
      assert.ok(++waits < count + 1_000, 'page inputs should reach the requested picture');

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
      for (let pulse = 0; pulse < streetShake.pulses; pulse++) {
        random();
      }
    },
    onPicture: (picture) => {
      // Keep digests instead of retaining a full device-sized image for every turn.
      pictures.push(frameOf(picture));
    },
  });

  const waitUntil = host.clock.waitUntil.bind(host.clock);

  host.clock.waitUntil = async (deadline, refresh) => {
    while (refresh && pictures.length < count && Object.hasOwn(refreshTimes, pictures.length)) {
      // A held menu can last longer on the page. Replay each sample at the same
      // fractional position between its two updates, independent of that hold.
      const elapsed = refreshTimes[pictures.length];
      const remaining = Math.ceil(elapsed / STEP_MS) * STEP_MS - elapsed;

      assert.ok(remaining > 0 && remaining <= STEP_MS);
      refresh(deadline - remaining);
    }

    return waitUntil(deadline);
  };

  host.renderer.resolution = resolution;
  // The page plays the long streets.
  const game = createGame({ artwork, font, streets: LONG_STREETS, ...host });

  await assert.rejects(game.run(), (error) => error === ended);

  return { pictures, game };
}
