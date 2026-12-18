import { STREET_LAYOUTS as directory, layoutPictureOf } from './adapters/street-layouts.mjs';
import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import test from 'node:test';
import { TEN_STREETS } from './adapters/ten-streets.mjs';

const manifests = new Map(
  readdirSync(directory)
    .filter((file) => file.endsWith('.json'))
    .map((file) => [
      file.replace(/\.json$/, ''),
      JSON.parse(readFileSync(new URL(file, directory))),
    ]),
);

// The street names its picture and says where its restart points lie in percent; its
// layout (tests/assets/street-layouts) states the same places in columns. They must agree.
for (const [index, street] of TEN_STREETS.entries()) {
  test(`street ${index + 1} names a picture and restart points its manifest states in columns`, () => {
    // Each street shows a picture of its own, as long as its layout picture.
    const manifest = manifests.get(layoutPictureOf(street.panorama.name));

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

test('every street shows a picture of its own, as long as its layout picture', () => {
  const names = TEN_STREETS.map(({ panorama }) => panorama.name);

  assert.equal(new Set(names).size, 10);

  for (const street of TEN_STREETS) {
    const layout = manifests.get(layoutPictureOf(street.panorama.name));

    assert.equal(street.panorama.width / 8, layout.endColumn, street.panorama.name);
  }
});
