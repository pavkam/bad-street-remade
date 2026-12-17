import { SHIPPED_PANORAMAS } from './adapters/shipped-panoramas.mjs';
import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import test from 'node:test';
import { ORIGINAL_PANORAMAS, originalPictureOf } from './adapters/original-artwork.mjs';

const originals = readdirSync(ORIGINAL_PANORAMAS).filter((file) => file.endsWith('.json'));

// A shipped background may be repainted, but the streets are played on it as on the original: the
// recordings and the scenarios rely on its size.
test('every street picture keeps the size of the original one it stands for', () => {
  for (const [name, picture] of SHIPPED_PANORAMAS) {
    const filename = `${originalPictureOf(name)}.json`;

    assert.ok(originals.includes(filename), name);
    const { size } = JSON.parse(readFileSync(new URL(filename, ORIGINAL_PANORAMAS)));

    assert.deepEqual([picture.width, picture.height], [size.width, size.height], name);
  }
});
