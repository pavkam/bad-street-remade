import { SHIPPED_PANORAMAS } from './adapters/shipped-panoramas.mjs';
import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import test from 'node:test';
import { layoutPictureOf, STREET_LAYOUTS } from './adapters/street-layouts.mjs';

const originals = readdirSync(STREET_LAYOUTS).filter((file) => file.endsWith('.json'));

// A shipped background may be repainted, but the tapes and the scenarios rely on the size of the
// street layout it stands for.
test('every street picture keeps the size of the layout it stands for', () => {
  for (const [name, picture] of SHIPPED_PANORAMAS) {
    const filename = `${layoutPictureOf(name)}.json`;

    assert.ok(originals.includes(filename), name);
    const { size } = JSON.parse(readFileSync(new URL(filename, STREET_LAYOUTS)));

    assert.deepEqual([picture.width, picture.height], [size.width, size.height], name);
  }
});
