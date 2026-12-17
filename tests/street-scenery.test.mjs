import {
  ORIGINAL_PANORAMAS as directory,
  originalPictureOf,
} from './adapters/original-artwork.mjs';
import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import test from 'node:test';
import { ORIGINAL_TEN } from './adapters/original-streets.mjs';

const manifests = new Map(
  readdirSync(directory)
    .filter((file) => file.endsWith('.json'))
    .map((file) => [
      file.replace(/\.json$/, ''),
      JSON.parse(readFileSync(new URL(file, directory))),
    ]),
);

// The street names its picture and says where its restart points lie in percent; the original's
// manifest (tests/assets/original-panoramas) states the same places in columns. They must agree.
for (const street of ORIGINAL_TEN) {
  test(`street ${street.id} names a picture and restart points its manifest states in columns`, () => {
    // Each street shows a picture of its own, as long as the original picture it showed.
    const manifest = manifests.get(originalPictureOf(street.panorama.name));

    assert.ok(manifest, `no manifest for ${street.panorama.name}`);
    assert.equal(street.columns, manifest.endColumn);

    const entries = Object.values(manifest.entries);

    for (const [index, checkpoint] of street.checkpoints.entries()) {
      assert.equal(
        street.columnAt(checkpoint.at ?? 0),
        entries[index].firstColumn,
        `first ${index}`,
      );
      assert.equal(
        street.columnAt(checkpoint.gate ?? 100),
        entries[index].endColumn ?? manifest.endColumn,
        `gate ${index}`,
      );
    }
  });
}

test('every street shows a picture of its own, as long as the original one it showed', () => {
  const names = ORIGINAL_TEN.map(({ panorama }) => panorama.name);

  assert.equal(new Set(names).size, 10);

  for (const street of ORIGINAL_TEN) {
    const original = manifests.get(originalPictureOf(street.panorama.name));

    assert.equal(street.panorama.width / 8, original.endColumn, street.panorama.name);
  }
});
