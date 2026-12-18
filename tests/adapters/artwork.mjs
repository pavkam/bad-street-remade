// The game's artwork as it ships, and picture files as the game holds them.
import { readFileSync } from 'node:fs';
import { colourOf, SCREEN_COLOURS } from '../../dist/rendering/colour.js';
import { BUNDLED_ARTWORK } from '../../dist/artwork/index.js';
import { decodeIndexedPng } from '../../tools/build/indexed-png.mjs';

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

/** Compute the expected pixels from the file independently of the build adapter. */
export function fileBitmap(path) {
  const { width, height, pixels, palette, transparent } = decodeIndexedPng(
    readFileSync(path),
    path,
  );

  return {
    width,
    height,
    pixels: Uint32Array.from(pixels, (index) =>
      index === transparent ? SCREEN_COLOURS.Transparent : colourOf(palette[index]),
    ),
  };
}
