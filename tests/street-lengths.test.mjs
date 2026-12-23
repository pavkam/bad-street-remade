import assert from 'node:assert/strict';
import test from 'node:test';
import { LONG_STREETS } from '../dist/streets/long-streets.js';
import { SHIPPED_STREETS } from '../dist/streets/shipped-streets.js';

for (const [name, streets] of Object.entries({ LONG_STREETS, SHIPPED_STREETS })) {
  test(`every street of ${name} shows a picture of its own, as long as the street`, () => {
    assert.equal(new Set(streets.map(({ panorama }) => panorama.name)).size, streets.length);

    for (const { panorama, columns } of streets) {
      // A column of the street is eight wide in a picture 200 high, which reaches behind the panel.
      assert.deepEqual([panorama.width, panorama.height], [columns * 8, 200], panorama.name);
    }
  });
}
