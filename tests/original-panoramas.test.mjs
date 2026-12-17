import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import test from 'node:test';
import { ORIGINAL_PANORAMAS } from './adapters/original-artwork.mjs';
import { BUNDLED_ARTWORK } from '../dist/resources.js';

const SHIPPED = new URL('../assets/graphics/panoramas/', import.meta.url);

/**
 * A manifest without its file names and patches: the size, the camera's frame and the restart points.
 * (A restart point that looks different is a whole picture of its own in the shipped folder.)
 */
function landmarks(folder, filename) {
  return JSON.parse(readFileSync(new URL(filename, folder)), (key, value) =>
    key === 'image' || key === 'patch' ? undefined : value,
  );
}

const originals = readdirSync(ORIGINAL_PANORAMAS).filter((file) => file.endsWith('.json'));

// A shipped background may be repainted, but the streets are played on it as on the original: the
// recordings and the scenarios rely on its size and its restart points.
test('every shipped background keeps the size and the landmarks of its original', () => {
  assert.deepEqual(
    readdirSync(SHIPPED).filter((file) => file.endsWith('.json')),
    originals,
  );

  for (const filename of originals) {
    assert.deepEqual(
      landmarks(SHIPPED, filename),
      landmarks(ORIGINAL_PANORAMAS, filename),
      filename,
    );
  }
});

test("a restart point the original redrew is a shipped picture of the street's size", () => {
  for (const filename of originals) {
    const original = JSON.parse(readFileSync(new URL(filename, ORIGINAL_PANORAMAS)));

    for (const [entry, { patch }] of Object.entries(original.entries)) {
      if (!patch) {
        continue;
      }

      const name = `${filename.replace(/\.json$/, '')}-${entry}`;
      const picture = BUNDLED_ARTWORK.panoramas.get(name);

      assert.ok(picture, name);
      assert.deepEqual(
        [picture.width, picture.height],
        [original.size.width, original.size.height],
      );
    }
  }
});
