import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import test from 'node:test';
import { patchImageName, PICTURE_NAMES } from '../tools/artwork/street-strips.mjs';

// The artwork check and the baker build the patch picture names with patchImageName; the manifests
// name the files that are in assets/graphics/panoramas. A rename on either side fails here at once,
// not in the artwork check that only the reference run reaches.
const directory = new URL('../assets/graphics/panoramas/', import.meta.url);
const checked = [];

for (const [level, prefix] of Object.entries(PICTURE_NAMES)) {
  test(`street ${level}: every patch picture of the manifest has the name the artwork check builds`, () => {
    const manifest = JSON.parse(readFileSync(new URL(`${prefix}.json`, directory)));

    for (const [entryName, entry] of Object.entries(manifest.entries)) {
      if (entry.patch === undefined) {
        continue;
      }

      for (const profile of ['cga', 'ega']) {
        const name = entry.patch.images[profile];

        assert.equal(
          name,
          patchImageName(prefix, entryName, profile),
          `${prefix} ${entryName} ${profile}`,
        );
        assert.ok(existsSync(new URL(name, directory)), `${name} exists`);
        checked.push(`${prefix} ${entryName} ${profile}`);
      }
    }
  });
}

test('the check is not empty: the final encounter of street 5 has its patch pictures', () => {
  assert.deepEqual(checked, [
    'poster-walls final-encounter cga',
    'poster-walls final-encounter ega',
  ]);
});
