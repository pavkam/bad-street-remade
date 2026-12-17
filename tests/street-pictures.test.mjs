import { SHIPPED_PANORAMAS } from './adapters/shipped-panoramas.mjs';
import assert from 'node:assert/strict';
import test from 'node:test';
import { readdirSync } from 'node:fs';
import { recordedPanorama as getPanorama } from './adapters/recorded/recorded-panoramas.mjs';
import { fileBitmap } from './adapters/artwork.mjs';
import { colourAt } from './adapters/engine-views.mjs';
import { SHIPPED_STREETS } from '../dist/streets/shipped-streets.js';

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

test("streets 1 and 6 show pictures of their own, the size of the original's", () => {
  const [first, sixth] = [SHIPPED_STREETS[0], SHIPPED_STREETS[5]];

  assert.notEqual(first.panorama.name, sixth.panorama.name);

  for (const street of [first, sixth]) {
    assert.deepEqual([street.panorama.width, street.panorama.height], [928, 168]);

    for (const checkpoint of street.checkpoints) {
      const picture = checkpoint.panorama ?? street.panorama;

      assert.deepEqual([picture.width, picture.height], [928, 168]);
    }
  }
});

test('only mapped street and checkpoint combinations select a panorama', () => {
  assert.equal(getPanorama('no-such-street', 0), undefined);
  assert.equal(getPanorama('grey-stoops', 2), undefined);
});

const pictures = readdirSync(directory).filter((file) => file.endsWith('.png'));

for (const filename of pictures) {
  test(`the street picture ${filename} is drawn as its file holds it`, () => {
    const picture = SHIPPED_PANORAMAS.get(filename.replace(/\.png$/, ''));
    const file = fileBitmap(new URL(filename, directory).pathname);

    assert.deepEqual([picture.width, picture.height], [file.width, file.height]);
    assert.deepEqual(composedPixels(picture), file.pixels);
  });
}

test("every panorama picture is a street's or one of its checkpoints'", () => {
  const named = new Set();

  for (const street of SHIPPED_STREETS) {
    named.add(`${street.panorama.name}.png`);

    for (const checkpoint of street.checkpoints) {
      named.add(`${(checkpoint.panorama ?? street.panorama).name}.png`);
    }
  }

  assert.deepEqual(pictures.sort(), [...named].sort());
});
