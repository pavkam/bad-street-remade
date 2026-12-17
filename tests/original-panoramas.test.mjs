import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import test from 'node:test';
import { ORIGINAL_PANORAMAS } from './adapters/original-artwork.mjs';

const SHIPPED = new URL('../assets/graphics/panoramas/', import.meta.url);

/** A manifest without its file names: the size, the camera's frame, the restart points and the patch rectangles. */
function landmarks(folder, filename) {
  return JSON.parse(readFileSync(new URL(filename, folder)), (key, value) =>
    key === 'image' ? undefined : value,
  );
}

const originals = readdirSync(ORIGINAL_PANORAMAS).filter((file) => file.endsWith('.json'));

// A shipped background may be repainted, but the streets are played on it as on the original: the
// recordings and the scenarios rely on its size, its restart points and what each patch covers.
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
