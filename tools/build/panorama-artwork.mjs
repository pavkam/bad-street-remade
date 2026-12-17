import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import { readImage } from '../artwork/png-image.mjs';

const directory = new URL('../../assets/graphics/panoramas/', import.meta.url);

/** Each street picture's manifest in `from`, by the picture's name. */
function manifests(from) {
  return readdirSync(from)
    .filter((file) => file.endsWith('.json'))
    .sort()
    .map((filename) => ({
      name: filename.replace(/\.json$/, ''),
      filename,
      street: JSON.parse(readFileSync(new URL(filename, from))),
    }));
}

/**
 * Every street's authored pictures, read and checked: the opening panorama and the rectangle each
 * patched restart point redraws over it, each as palette indices, row by row. A picture that
 * several streets draw is stored once, under its name; a patch is named by its manifest entry.
 * `from` is the folder, the shipped one by default (the tests also read the original set).
 */
export function readStreetPictures(from = directory) {
  return manifests(from).map(({ name, filename, street }) => {
    const { width, height } = street.size;
    const patches = {};

    for (const [entryName, { patch }] of Object.entries(street.entries)) {
      if (!patch) {
        continue;
      }

      assert.ok(
        patch.x >= 0 &&
          patch.y >= 0 &&
          patch.x + patch.width <= width &&
          patch.y + patch.height <= height,
        `Invalid patch bounds in ${filename}`,
      );

      patches[entryName] = {
        x: patch.x,
        y: patch.y,
        width: patch.width,
        height: patch.height,
        pixels: readImage(patch.image, patch, from),
      };
    }

    return {
      name,
      width,
      height,
      opening: readImage(street.image, street.size, from),
      patches,
    };
  });
}

/**
 * The length of each street picture in world columns, by its name: what the rules need of a street
 * without its pixels (the module the game's rules import, `compiled-street-lengths`).
 */
export function streetLengths() {
  return Object.fromEntries(
    manifests(directory).map(({ name, street }) => [name, street.size.width / street.columnWidth]),
  );
}
