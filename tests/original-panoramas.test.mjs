import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import test from 'node:test';
import { ORIGINAL_PANORAMAS } from './adapters/original-artwork.mjs';
import { BUNDLED_ARTWORK } from '../dist/rendering/artwork.js';

const originals = readdirSync(ORIGINAL_PANORAMAS).filter((file) => file.endsWith('.json'));

// A shipped background may be repainted, but the streets are played on it as on the original: the
// recordings and the scenarios rely on its size.
test('every shipped background keeps the size of its original', () => {
  for (const filename of originals) {
    const { size } = JSON.parse(readFileSync(new URL(filename, ORIGINAL_PANORAMAS)));
    const picture = BUNDLED_ARTWORK.panoramas.get(filename.replace(/\.json$/, ''));

    assert.ok(picture, filename);
    assert.deepEqual([picture.width, picture.height], [size.width, size.height], filename);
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
