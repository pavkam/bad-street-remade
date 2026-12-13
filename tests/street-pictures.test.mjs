import assert from 'node:assert/strict';
import test from 'node:test';
import { getStreetPicture } from '../dist/data/street-pictures.js';
import { readStreet, street } from '../tools/artwork/street-one.mjs';

for (const profile of ['cga', 'ega']) {
  for (const [checkpoint, entry] of [street.entries.opening, street.entries.checkpoint].entries()) {
    test(`level 1 and 6 share the authored ${profile} panorama at entry ${checkpoint}`, () => {
      const picture = getStreetPicture(1, checkpoint, profile);

      assert.equal(getStreetPicture(6, checkpoint, profile), picture);
      assert.deepEqual([picture.width, picture.height], [928, 168]);
      assert.deepEqual(Buffer.from(picture.pixels), readStreet(profile, entry));
    });
  }
}

test('only mapped level and checkpoint combinations select a panorama', () => {
  assert.equal(getStreetPicture(3, 0, 'ega'), undefined);
  assert.equal(getStreetPicture(1, 2, 'cga'), undefined);
});
