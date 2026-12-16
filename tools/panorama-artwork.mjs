import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import { readImage } from './artwork/png-image.mjs';

const directory = new URL('../assets/graphics/panoramas/', import.meta.url);

/** The longest run one pair of the packed pixels holds: its count is a byte. */
const LONGEST_RUN = 255;

/** One picture's palette indices, row by row, as runs (a byte of index, a byte of count) in base64 text. */
function packPixels(pixels) {
  const runs = [];

  for (let at = 0; at < pixels.length;) {
    let end = at + 1;

    while (end < pixels.length && pixels[end] === pixels[at] && end - at < LONGEST_RUN) {
      end++;
    }

    runs.push(pixels[at], end - at);
    at = end;
  }

  return Buffer.from(runs).toString('base64');
}

/**
 * Compiles each street's authored pictures into the module the game loads: the opening panorama
 * and the rectangle each patched restart point redraws over it, each as palette indices. A picture that several streets draw is stored once, under its name; the columns its manifest states
 * travel with it so entering a street can check them against the street's own.
 */
export function compileStreetPictures() {
  return readdirSync(directory)
    .filter((file) => file.endsWith('.json'))
    .sort()
    .map((filename) => {
      const street = JSON.parse(readFileSync(new URL(filename, directory)));
      const { width, height } = street.size;

      // The entries that redraw part of the picture, by the name the street's stretches give them.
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
          pixels: packPixels(readImage(patch.image, patch)),
        };
      }

      return {
        name: filename.replace(/\.json$/, ''),
        width,
        height,
        opening: packPixels(readImage(street.image, street.size)),
        patches,
      };
    });
}
