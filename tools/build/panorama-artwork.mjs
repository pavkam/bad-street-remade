import { readdirSync, readFileSync } from 'node:fs';
import { decodeIndexedPng } from './indexed-png.mjs';

const directory = new URL('../../assets/graphics/panoramas/', import.meta.url);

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
 * The length of each street picture in world columns, by its name: its width over a column's (the
 * module the game's rules import, `compiled-street-lengths`). Read after the sources are compiled.
 */
export async function streetLengths() {
  const [{ STREET_COLUMN_UNITS }, { unitsToPicture }] = await Promise.all([
    import('../../dist/streets/coordinates.js'),
    import('../../dist/rendering/drawing.js'),
  ]);

  return Object.fromEntries(
    readPanoramaPictures().map(({ name, width }) => [
      name,
      width / unitsToPicture(STREET_COLUMN_UNITS),
    ]),
  );
}
