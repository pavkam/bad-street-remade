import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import test from 'node:test';
import { Street } from '../dist/streets/street.js';
import { ORIGINAL_TEN } from './adapters/original-streets.mjs';
import { ORIGINAL_PANORAMAS as directory } from './adapters/original-artwork.mjs';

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
    // Streets 6 to 10 show a dusk repaint of the original picture they shared with streets 1 to 5.
    const manifest = manifests.get(street.panorama.replace(/^dusk-/, ''));

    assert.ok(manifest, `no manifest for ${street.panorama}`);
    assert.equal(Street.panoramaLength(street.panorama), manifest.endColumn);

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

test("the street five places later shows the dusk repaint of the first one's picture", () => {
  for (let id = 1; id <= 5; id++) {
    assert.equal(`dusk-${ORIGINAL_TEN[id - 1].panorama}`, ORIGINAL_TEN[id + 4].panorama);
  }

  // Streets 1 to 5 draw the five pictures of the original, repainted; more panoramas may exist beside them.
  const drawn = new Set(ORIGINAL_TEN.slice(0, 5).map(({ panorama }) => panorama));

  assert.equal(drawn.size, 5);
  assert.ok([...drawn].every((name) => manifests.has(name)));
});
