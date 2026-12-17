import assert from 'node:assert/strict';
import test from 'node:test';
import { readdirSync, readFileSync } from 'node:fs';
import { recordedPanorama as getPanorama } from './adapters/recorded/recorded-panoramas.mjs';
import { fileBitmap } from './adapters/artwork.mjs';
import { colourAt } from './adapters/engine-views.mjs';
import { BUNDLED_ARTWORK } from '../dist/resources.js';
import { ORIGINAL_STREETS } from '../dist/streets/original-streets.js';

const directory = new URL('../assets/graphics/panoramas/', import.meta.url);

/** Every colour of a street picture, left to right and top to bottom, however it is stored. */
function composedPixels(picture) {
  const pixels = new Uint32Array(picture.width * picture.height);

  for (let y = 0; y < picture.height; y++) {
    for (let x = 0; x < picture.width; x++) {
      pixels[y * picture.width + x] = colourAt(picture, x, y);
    }
  }

  return pixels;
}

for (const checkpoint of [0, 1]) {
  test(`streets 1 and 6 share the authored panorama at entry ${checkpoint}`, () => {
    const picture = getPanorama('grey-stoops', checkpoint);

    assert.equal(getPanorama(ORIGINAL_STREETS[5].panorama, checkpoint), picture);
    assert.deepEqual([picture.width, picture.height], [928, 168]);
  });
}

test('only mapped street and checkpoint combinations select a panorama', () => {
  assert.equal(getPanorama('no-such-street', 0), undefined);
  assert.equal(getPanorama('grey-stoops', 2), undefined);
});

const pictures = readdirSync(directory).filter((file) => file.endsWith('.png'));

for (const filename of pictures) {
  test(`the street picture ${filename} is drawn as its file holds it`, () => {
    const picture = BUNDLED_ARTWORK.panoramas.get(filename.replace(/\.png$/, ''));
    const file = fileBitmap(new URL(filename, directory).pathname);

    assert.deepEqual([picture.width, picture.height], [file.width, file.height]);
    assert.deepEqual(composedPixels(picture), file.pixels);
  });
}

test("every panorama picture is a street's or one of its checkpoints', and every manifest names its picture", () => {
  const named = new Set();

  for (const filename of readdirSync(directory).filter((file) => file.endsWith('.json'))) {
    named.add(JSON.parse(readFileSync(new URL(filename, directory))).image);
  }

  for (const street of ORIGINAL_STREETS) {
    for (const checkpoint of street.checkpoints) {
      named.add(`${checkpoint.panorama ?? street.panorama}.png`);
    }
  }

  assert.deepEqual(pictures.sort(), [...named].sort());
});
