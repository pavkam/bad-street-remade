import assert from 'node:assert/strict';
import test from 'node:test';
import { readdirSync, readFileSync } from 'node:fs';
import { recordedPanorama as getPanorama } from './adapters/recorded/recorded-panoramas.mjs';
import { pixelAt } from './adapters/engine-views.mjs';
import { readImage, readStreet, street } from '../tools/artwork/png-image.mjs';
import { ORIGINAL_STREETS } from '../dist/scenarios/original-streets.js';

/** Every pixel of a street picture, left to right and top to bottom, however it is stored. */
function composedPixels(picture) {
  const pixels = new Uint8Array(picture.width * picture.height);

  for (let y = 0; y < picture.height; y++) {
    for (let x = 0; x < picture.width; x++) {
      pixels[y * picture.width + x] = pixelAt(picture, x, y);
    }
  }

  return pixels;
}

for (const [checkpoint, entry] of [
  street.entries.opening,
  street.entries['second-encounter'],
].entries()) {
  test(`streets 1 and 6 share the authored panorama at entry ${checkpoint}`, () => {
    const picture = getPanorama('grey-stoops', checkpoint);

    assert.equal(getPanorama(ORIGINAL_STREETS[5].panorama, checkpoint), picture);
    assert.deepEqual([picture.width, picture.height], [928, 168]);
    assert.deepEqual(Buffer.from(composedPixels(picture)), readStreet(entry));
  });
}

test('only mapped street and checkpoint combinations select a panorama', () => {
  assert.equal(getPanorama('no-such-street', 0), undefined);
  assert.equal(getPanorama('grey-stoops', 2), undefined);
});

const directory = new URL('../assets/graphics/panoramas/', import.meta.url);

for (const filename of readdirSync(directory).filter((file) => file.endsWith('.json'))) {
  const layout = JSON.parse(readFileSync(new URL(filename, directory)));
  const name = filename.replace(/\.json$/, '');

  test(`every ${filename} checkpoint uses the authored pixels over its full reachable street`, () => {
    const base = readImage(layout.image, layout.size);

    for (const [checkpoint, entry] of Object.values(layout.entries).entries()) {
      const expected = Buffer.from(base);

      if (entry.patch) {
        const patch = entry.patch;
        const overlay = readImage(patch.image, patch);

        for (let row = 0; row < patch.height; row++) {
          overlay.copy(
            expected,
            (patch.y + row) * layout.size.width + patch.x,
            row * patch.width,
            (row + 1) * patch.width,
          );
        }
      }

      const picture = getPanorama(name, checkpoint);

      assert.deepEqual([picture.width, picture.height], [layout.size.width, layout.size.height]);
      assert.ok(Buffer.from(composedPixels(picture)).equals(expected));

      if (!entry.patch) {
        assert.equal(getPanorama(name, 0), picture);
      }
    }
  });
}

test('every picture a panorama manifest names exists, and every panorama picture is named by a manifest', () => {
  const named = new Set();

  for (const filename of readdirSync(directory).filter((file) => file.endsWith('.json'))) {
    const layout = JSON.parse(readFileSync(new URL(filename, directory)));

    named.add(layout.image);

    for (const entry of Object.values(layout.entries)) {
      if (entry.patch) {
        named.add(entry.patch.image);
      }
    }
  }

  const pictures = readdirSync(directory).filter((file) => file.endsWith('.png'));

  assert.deepEqual(pictures.sort(), [...named].sort());
});
