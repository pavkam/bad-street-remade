import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import test from 'node:test';
import { panoramaColumns } from '../dist/game/rendering/scene/panorama.js';
import { endColumnOf } from '../dist/game/streets/scenery.js';
import { ORIGINAL_STREETS } from '../dist/scenarios/original-streets.js';
import { STREET_DEFINITIONS } from './adapters/shipped.mjs';

const directory = new URL('../assets/graphics/panoramas/', import.meta.url);
const manifests = new Map(
  readdirSync(directory)
    .filter((file) => file.endsWith('.json'))
    .map((file) => [
      file.replace(/\.json$/, ''),
      JSON.parse(readFileSync(new URL(file, directory))),
    ]),
);

// The street states its picture and columns; the manifest states them for the artwork tools. They
// are one fact, so they must agree.
for (const definition of [ORIGINAL_STREETS.definition(0), ...STREET_DEFINITIONS]) {
  const { scenery } = definition;

  test(`street ${definition.id} names a picture and columns its manifest states too`, () => {
    const manifest = manifests.get(scenery.panorama);

    assert.ok(manifest, `no manifest for ${scenery.panorama}`);
    assert.equal(scenery.endColumn, manifest.endColumn);
    assert.deepEqual(
      scenery.checkpoints.map(({ firstColumn }) => firstColumn),
      Object.values(manifest.entries)
        .slice(0, scenery.checkpoints.length)
        .map(({ firstColumn }) => firstColumn),
    );

    for (const [index, entry] of Object.values(manifest.entries).entries()) {
      assert.equal(endColumnOf(scenery, index), entry.endColumn ?? manifest.endColumn);
    }

    assert.deepEqual(panoramaColumns(scenery.panorama), {
      endColumn: manifest.endColumn,
      firstColumns: Object.values(manifest.entries).map(({ firstColumn }) => firstColumn),
    });
  });
}

test('the five pictures are each drawn by the street and the one five places later', () => {
  for (let id = 1; id <= 5; id++) {
    assert.equal(
      ORIGINAL_STREETS.definition(id).scenery,
      ORIGINAL_STREETS.definition(id + 5).scenery,
    );
  }

  assert.equal(manifests.size, 5);
});
