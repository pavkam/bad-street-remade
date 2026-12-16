import assert from 'node:assert/strict';
import test from 'node:test';
import { readdirSync, readFileSync } from 'node:fs';
import { getPanorama } from '../dist/game/rendering/scene/panorama.js';
import { composedPixels } from './pins/street-composition/street-composition.mjs';
import { readImage, readStreet, street } from '../tools/artwork/png-image.mjs';
import { ORIGINAL_STREETS } from '../dist/scenarios/original-streets.js';

for (const profile of ['cga', 'ega']) {
  for (const [checkpoint, entry] of [
    street.entries.opening,
    street.entries['second-encounter'],
  ].entries()) {
    test(`streets 1 and 6 share the authored ${profile} panorama at entry ${checkpoint}`, () => {
      const picture = getPanorama('grey-stoops', checkpoint, profile);

      assert.equal(
        getPanorama(ORIGINAL_STREETS.definition(6).scenery.panorama, checkpoint, profile),
        picture,
      );
      assert.deepEqual([picture.width, picture.height], [928, 168]);
      assert.deepEqual(Buffer.from(composedPixels(picture)), readStreet(profile, entry));
    });
  }
}

test('only mapped street and checkpoint combinations select a panorama', () => {
  assert.equal(getPanorama('no-such-street', 0, 'ega'), undefined);
  assert.equal(getPanorama('grey-stoops', 2, 'cga'), undefined);
});

const directory = new URL('../assets/graphics/panoramas/', import.meta.url);

for (const filename of readdirSync(directory).filter((file) => file.endsWith('.json'))) {
  const layout = JSON.parse(readFileSync(new URL(filename, directory)));
  const name = filename.replace(/\.json$/, '');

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

        const picture = getPanorama(name, checkpoint, profile);

        assert.deepEqual([picture.width, picture.height], [layout.size.width, layout.size.height]);
        assert.ok(Buffer.from(composedPixels(picture)).equals(expected));

        if (!entry.patch) {
          assert.equal(getPanorama(name, 0, profile), picture);
        }
      }
    });
  }
}

test('every picture a panorama manifest names exists, and every panorama picture is named by a manifest', () => {
  const named = new Set();

  for (const filename of readdirSync(directory).filter((file) => file.endsWith('.json'))) {
    const layout = JSON.parse(readFileSync(new URL(filename, directory)));

    for (const images of [
      layout.images,
      ...Object.values(layout.entries).flatMap((entry) =>
        entry.patch ? [entry.patch.images] : [],
      ),
    ]) {
      for (const picture of Object.values(images)) {
        named.add(picture);
      }
    }
  }

  const pictures = readdirSync(directory).filter((file) => file.endsWith('.png'));

  assert.deepEqual(pictures.sort(), [...named].sort());
});
