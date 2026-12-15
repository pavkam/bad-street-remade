import assert from 'node:assert/strict';
import test from 'node:test';
import { readdirSync, readFileSync } from 'node:fs';
import { getStreetPicture } from '../dist/game/rendering/scene/street-pictures.js';
import { composedPixels } from './pins/street-composition/street-composition.mjs';
import { readImage, readStreet, street } from '../tools/artwork/street-one.mjs';

for (const profile of ['cga', 'ega']) {
  for (const [checkpoint, entry] of [street.entries.opening, street.entries.checkpoint].entries()) {
    test(`level 1 and 6 share the authored ${profile} panorama at entry ${checkpoint}`, () => {
      const picture = getStreetPicture(1, checkpoint, profile);

      assert.equal(getStreetPicture(6, checkpoint, profile), picture);
      assert.deepEqual([picture.width, picture.height], [928, 168]);
      assert.deepEqual(Buffer.from(composedPixels(picture)), readStreet(profile, entry));
    });
  }
}

test('only mapped level and checkpoint combinations select a panorama', () => {
  assert.equal(getStreetPicture(11, 0, 'ega'), undefined);
  assert.equal(getStreetPicture(1, 2, 'cga'), undefined);
});

const directory = new URL('../assets/graphics/panoramas/', import.meta.url);

for (const filename of readdirSync(directory).filter((file) => file.endsWith('.json'))) {
  const layout = JSON.parse(readFileSync(new URL(filename, directory)));

  for (const profile of ['cga', 'ega']) {
    test(`every ${filename} ${profile} checkpoint uses the authored pixels over its full reachable street`, () => {
      const base = readImage(layout.images[profile], layout.size);

      for (const [checkpoint, entry] of Object.values(layout.entries).entries()) {
        const expected = Buffer.from(base);

        if (entry.patch) {
          const patch = entry.patch;
          const overlay = readImage(patch.images[profile], patch);

          for (let row = 0; row < patch.height; row++) {
            overlay.copy(
              expected,
              (patch.y + row) * layout.size.width + patch.x,
              row * patch.width,
              (row + 1) * patch.width,
            );
          }
        }

        const picture = getStreetPicture(layout.streetIds[0], checkpoint, profile);

        assert.deepEqual([picture.width, picture.height], [layout.size.width, layout.size.height]);
        assert.ok(Buffer.from(composedPixels(picture)).equals(expected));
        assert.equal(getStreetPicture(layout.streetIds[1], checkpoint, profile), picture);

        if (!entry.patch) {
          assert.equal(getStreetPicture(layout.streetIds[0], 0, profile), picture);
        }
      }
    });
  }
}
