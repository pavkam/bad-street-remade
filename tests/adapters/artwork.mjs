// The game's artwork as it ships, and picture files as the game holds them.
import { readFileSync } from 'node:fs';
import { BUNDLED_ARTWORK } from '../../dist/artwork/bundled-artwork.js';
import { decodeIndexedPng } from '../../tools/build/indexed-png.mjs';
import { bitmapOf } from '../../dist/artwork/pictures.js';

/** The game's artwork, as it ships. */
export function loadRuntimeArtwork() {
  return BUNDLED_ARTWORK;
}

/** A picture file under assets/graphics: a sprite as the game holds it, another picture as the build decodes it. */
export function bitmapFile(file) {
  const path = `assets/graphics/${file.replace(/\.png$/, '')}.png`;

  return file.startsWith('sprites/')
    ? fileBitmap(path)
    : decodeIndexedPng(readFileSync(path), file);
}

/** A picture file as the game holds it: each pixel the colour the file gives its number, the file's transparent number a hole. */
export function fileBitmap(path) {
  const { width, height, pixels, palette, transparent } = decodeIndexedPng(
    readFileSync(path),
    path,
  );

  return bitmapOf(width, height, pixels, palette, transparent);
}
