import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import { gzipSync } from 'node:zlib';
import { readImage } from './artwork/png-image.mjs';

const directory = new URL('../assets/graphics/panoramas/', import.meta.url);
const PROFILES = ['cga', 'ega'];

/** One picture's palette indices, row by row, as compressed base64 text. */
function packPixels(pixels) {
  return gzipSync(pixels, { level: 9 }).toString('base64');
}

/**
 * Compiles each street's authored pictures into the module the game loads: the opening panorama
 * and the rectangle every checkpoint redraws over it, each as palette indices for both display
 * profiles. A picture that several streets draw is stored once, under its name; the columns its manifest states
 * travel with it so entering a street can check them against the street's own.
 */
export function compileStreetPictures() {
  return readdirSync(directory)
    .filter((file) => file.endsWith('.json'))
    .sort()
    .map((filename) => {
      const street = JSON.parse(readFileSync(new URL(filename, directory)));
      const { width, height } = street.size;

      // The entries are the street's checkpoints in order; one without a patch redraws nothing.
      const checkpoints = Object.values(street.entries).map(({ patch }) => {
        if (!patch) {
          return null;
        }

        assert.ok(
          patch.x >= 0 &&
            patch.y >= 0 &&
            patch.x + patch.width <= width &&
            patch.y + patch.height <= height,
          `Invalid patch bounds in ${filename}`,
        );

        return {
          x: patch.x,
          y: patch.y,
          width: patch.width,
          height: patch.height,
          pixels: Object.fromEntries(
            PROFILES.map((profile) => [
              profile,
              packPixels(readImage(patch.images[profile], patch)),
            ]),
          ),
        };
      });

      return {
        name: filename.replace(/\.json$/, ''),
        endColumn: street.endColumn,
        firstColumns: Object.values(street.entries).map(({ firstColumn }) => firstColumn),
        width,
        height,
        opening: Object.fromEntries(
          PROFILES.map((profile) => [
            profile,
            packPixels(readImage(street.images[profile], street.size)),
          ]),
        ),
        checkpoints,
      };
    });
}
