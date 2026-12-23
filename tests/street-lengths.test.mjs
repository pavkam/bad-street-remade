import assert from 'node:assert/strict';
import test from 'node:test';
import { SHIPPED_STREETS } from '../dist/streets/shipped-streets.js';

test('every street shows a picture of its own, as long as the street', () => {
  const names = new Set(SHIPPED_STREETS.map(({ panorama }) => panorama.name));

  assert.equal(names.size, SHIPPED_STREETS.length);

  for (const { panorama, columns } of SHIPPED_STREETS) {
    // A column of the street is eight wide in a picture 200 high, which reaches behind the panel.
    assert.deepEqual([panorama.width, panorama.height], [columns * 8, 200], panorama.name);
  }
});
