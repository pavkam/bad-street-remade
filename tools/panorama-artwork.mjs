import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import { gzipSync } from 'node:zlib';
import { readImage } from './artwork/street-one.mjs';

const directory = new URL('../assets/graphics/panoramas/', import.meta.url);

// Each source PNG is stored once. Entries with identical artwork share an image.
export function compileStreetPictures() {
  const claimed = new Set();

  return readdirSync(directory)
    .filter((file) => file.endsWith('.json'))
    .sort()
    .map((filename) => {
      const street = JSON.parse(readFileSync(new URL(filename, directory)));
      const { width, height } = street.size;
      const entries = Object.values(street.entries);

      for (const level of street.levels) {
        assert.ok(!claimed.has(level), `Duplicate street for level ${level}`);
        claimed.add(level);
      }

      const patches = entries.map(({ patch }) => {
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

        return { x: patch.x, y: patch.y, width: patch.width, height: patch.height };
      });
      const images = {};

      for (const profile of ['cga', 'ega']) {
        const pieces = [readImage(street.images[profile], street.size)];

        for (const { patch } of entries) {
          if (patch) {
            pieces.push(readImage(patch.images[profile], patch));
          }
        }

        images[profile] = gzipSync(Buffer.concat(pieces), { level: 9 }).toString('base64');
      }

      return { levels: street.levels, width, height, patches, images };
    });
}
