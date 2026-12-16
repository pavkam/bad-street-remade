import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import test from 'node:test';
import { columnAt } from '../dist/game/streets/encounter.js';
import { panoramaLength } from '../dist/game/rendering/scene/panorama.js';
import { ORIGINAL_TEN } from './adapters/original-streets.mjs';

const directory = new URL('../assets/graphics/panoramas/', import.meta.url);
const manifests = new Map(
  readdirSync(directory)
    .filter((file) => file.endsWith('.json'))
    .map((file) => [
      file.replace(/\.json$/, ''),
      JSON.parse(readFileSync(new URL(file, directory))),
    ]),
);

// The street names its picture and says where its restart points lie in percent; the manifest states
// the columns for the artwork tools. They are one fact, so they must agree.
for (const street of ORIGINAL_TEN) {
  test(`street ${street.id} names a picture and restart points its manifest states in columns`, () => {
    const manifest = manifests.get(street.panorama);

    assert.ok(manifest, `no manifest for ${street.panorama}`);
    assert.equal(panoramaLength(street.panorama), manifest.endColumn);

    const entries = Object.values(manifest.entries);

    for (const [index, checkpoint] of street.checkpoints.entries()) {
      assert.equal(
        columnAt(street, checkpoint.at ?? 0),
        entries[index].firstColumn,
        `first ${index}`,
      );
      assert.equal(
        columnAt(street, checkpoint.gate ?? 100),
        entries[index].endColumn ?? manifest.endColumn,
        `gate ${index}`,
      );
    }
  });
}

test('the five pictures are each drawn by the street and the one five places later', () => {
  for (let id = 1; id <= 5; id++) {
    assert.equal(ORIGINAL_TEN[id - 1].panorama, ORIGINAL_TEN[id + 4].panorama);
  }

  // The ten use five pictures, and every one has its manifest; more panoramas may exist beside them.
  const drawn = new Set(ORIGINAL_TEN.map(({ panorama }) => panorama));

  assert.equal(drawn.size, 5);
  assert.ok([...drawn].every((name) => manifests.has(name)));
});
