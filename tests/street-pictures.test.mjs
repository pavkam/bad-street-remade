import { SHIPPED_PICTURES } from './adapters/shipped-panoramas.mjs';
import assert from 'node:assert/strict';
import test from 'node:test';
import { readdirSync } from 'node:fs';
import { fileBitmap } from './adapters/artwork.mjs';
import { colorAt } from './adapters/engine-views.mjs';
import { SCREEN_COLORS } from '../dist/rendering/color.js';
import { SHIPPED_STREETS } from '../dist/streets/shipped-streets.js';

const directory = new URL('../assets/graphics/panoramas/', import.meta.url);

/** Every color of a street picture, left to right and top to bottom, however it is stored. */
function composedPixels(picture) {
  const pixels = new Uint32Array(picture.width * picture.height);

  for (let y = 0; y < picture.height; y++) {
    for (let x = 0; x < picture.width; x++) {
      pixels[y * picture.width + x] = colorAt(picture, x, y);
    }
  }

  return pixels;
}

test('streets 1 and 6 show pictures of their own, 928 by 168', () => {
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

const pictures = readdirSync(directory).filter((file) => file.endsWith('.png'));

for (const filename of pictures) {
  test(`the street picture ${filename} is opaque and drawn as its file holds it`, () => {
    const picture = SHIPPED_PICTURES.get(filename.replace(/\.png$/, ''));
    const file = fileBitmap(new URL(filename, directory).pathname);

    assert.deepEqual([picture.width, picture.height], [file.width, file.height]);
    assert.ok(
      !file.pixels.includes(SCREEN_COLORS.Transparent),
      'the street must cover the previous frame',
    );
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
