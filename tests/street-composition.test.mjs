import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { getStreetPicture } from '../dist/data/street-pictures.js';

/** Every pixel of a street picture, left to right and top to bottom, however it is stored. */
export function composedPixels(picture) {
  const pixels = new Uint8Array(picture.width * picture.height);

  for (let y = 0; y < picture.height; y++) {
    for (let x = 0; x < picture.width; x++) {
      pixels[y * picture.width + x] = picture.pixels
        ? picture.pixels[y * picture.width + x]
        : picture.pixelAt(x, y);
    }
  }

  return pixels;
}

export function streetHashes() {
  const hashes = {};

  for (let level = 1; level <= 10; level++) {
    for (const profile of ['cga', 'ega']) {
      for (let checkpoint = 0; checkpoint < 3; checkpoint++) {
        const picture = getStreetPicture(level, checkpoint, profile);

        if (picture) {
          hashes[`${level}/${profile}/${checkpoint}`] = [
            picture.width,
            picture.height,
            createHash('sha256').update(composedPixels(picture)).digest('hex'),
          ];
        }
      }
    }
  }

  return hashes;
}

// The composed picture of every entry, recorded before checkpoints became patches over one
// shared opening panorama.
test('every street entry composes to the recorded picture', () => {
  const path = new URL('./fixtures/street-composition.json', import.meta.url);

  assert.deepEqual(streetHashes(), JSON.parse(readFileSync(path, 'utf8')));
});
