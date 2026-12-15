import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { project, readStreet, street } from '../tools/artwork/street-one.mjs';

const recorded = JSON.parse(
  readFileSync(new URL('../tools/artwork/street-one-observations.json', import.meta.url)),
);

test('street one places its first playable crop and its final edge in display coordinates', () => {
  assert.deepEqual(street.origin, { x: 0, y: 32 });
  assert.deepEqual(street.viewport, { width: 320, height: 168 });
  assert.equal(street.size.width, street.endColumn * street.columnWidth);
  assert.equal(street.size.height, street.viewport.height);
  assert.deepEqual(street.streetIds, [1, 6]);
});

for (const profile of ['cga', 'ega']) {
  test(`${profile} street PNGs reproduce every playable crop on both original entries`, () => {
    for (const [checkpoint, entry] of [
      street.entries.opening,
      street.entries.checkpoint,
    ].entries()) {
      const pixels = readStreet(profile, entry);
      const digest = createHash('sha256');

      for (let column = entry.playableColumn; column <= street.endColumn; column++) {
        const view = project(pixels, entry, column);
        // Phase 7 through 0 share the same passive pixels. The last column
        // stays at phase 7 for the arrival and two further gate-held updates.
        const frames = column === street.endColumn ? 3 : 8;

        for (let frame = 0; frame < frames; frame++) {
          digest.update(view);
        }
      }

      const result = digest.digest('hex');

      for (const level of street.streetIds) {
        assert.equal(result, recorded[`${profile}-${level}-${checkpoint}`].playableUnderlay);
      }
    }
  });

  test(`${profile} checkpoint patch changes 200 lower-edge pixels then scrolls away`, () => {
    const opening = readStreet(profile, street.entries.opening);
    const restart = readStreet(profile, street.entries.checkpoint);
    let pixelsChanged = 0;

    for (let i = 0; i < opening.length; i++) {
      if (opening[i] !== restart[i]) {
        pixelsChanged++;
        const x = i % street.size.width;
        const y = Math.floor(i / street.size.width);

        assert.ok(x >= 320 && x < 352 && y >= 149 && y < 168);
      }
    }

    assert.equal(pixelsChanged, 200);

    for (let column = 80; column <= 87; column++) {
      const entry = street.entries.checkpoint;
      const difference = Buffer.compare(
        project(opening, entry, column),
        project(restart, entry, column),
      );

      assert.equal(difference === 0, column >= 84, `camera column ${column}`);
    }
  });
}
