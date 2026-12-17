import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import test from 'node:test';
import { patchImageName, PICTURE_NAMES } from '../tools/artwork/street-strips.mjs';

// The artwork check and the baker build the patch picture names with patchImageName; the original
// manifests name the files that are in tests/assets/original-panoramas (the set those tools check). A rename on either side fails here at once,
// not in the artwork check that only the reference run reaches.
const directory = new URL('./assets/original-panoramas/', import.meta.url);
const checked = [];

for (const [level, prefix] of Object.entries(PICTURE_NAMES)) {
  test(`street ${level}: every patch picture of the manifest has the name the artwork check builds`, () => {
    const manifest = JSON.parse(readFileSync(new URL(`${prefix}.json`, directory)));

    for (const [entryName, entry] of Object.entries(manifest.entries)) {
      if (entry.patch === undefined) {
        continue;
      }

      const name = entry.patch.image;

      assert.equal(name, patchImageName(prefix, entryName), `${prefix} ${entryName}`);
      assert.ok(existsSync(new URL(name, directory)), `${name} exists`);
      checked.push(`${prefix} ${entryName}`);
    }
  });
}

test('the check is not empty: the final encounter of street 5 has its patch pictures', () => {
  assert.deepEqual(checked, ['poster-walls final-encounter']);
});

test('a restart point names a street picture the game has', async () => {
  const { BUNDLED_ARTWORK } = await import('../dist/resources.js');
  const { ORIGINAL_STREETS } = await import('../dist/streets/original-streets.js');

  for (const street of ORIGINAL_STREETS) {
    for (const checkpoint of street.checkpoints) {
      const name = checkpoint.panorama ?? street.panorama;

      assert.ok(BUNDLED_ARTWORK.panoramas.has(name), `street ${String(street.id)}: ${name}`);
    }
  }
});
