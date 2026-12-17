import { readdirSync, readFileSync } from 'node:fs';
import { decodeIndexedPng } from './indexed-png.mjs';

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
 * Every street picture in `from` (the shipped folder by default), by its file's name: its size, its
 * numbers row by row and the colours its file gives them. A checkpoint whose street looks different is a
 * picture of its own, named by the street's checkpoint.
 */
export function readPanoramaPictures(from = directory) {
  return readdirSync(from)
    .filter((file) => file.endsWith('.png'))
    .sort()
    .map((filename) => {
      const { width, height, pixels, palette } = decodeIndexedPng(
        new Uint8Array(readFileSync(new URL(filename, from))),
        filename,
      );

      return { name: filename.replace(/\.png$/, ''), width, height, pixels, colours: palette };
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
