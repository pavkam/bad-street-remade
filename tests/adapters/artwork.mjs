// Lists the pose-name keyed sprites in the global image numbering the pinned fixtures (actor-poses, asset-allocation) use.
import { readFileSync } from 'node:fs';
import { RECORDED_SPRITE_FILES } from './recorded/pose-numbers.mjs';
import { BUNDLED_ARTWORK } from '../../dist/artwork/bundled-artwork.js';
import { decodeIndexedPng } from '../../tools/build/indexed-png.mjs';
import { bitmapOf } from '../../dist/artwork/pictures.js';

/** The 1 x 1 picture the recordings gave every pose that draws nothing; the game has none. */
const RECORDED_BLANK = 'blank';
const BLANK = { width: 1, height: 1, pixels: Uint32Array.of(0) };

/**
 * Test adapter: the sprites (a Map or a record by image name) in the order of the poses, which is
 * the global image number the renderer and the pinned fixtures use.
 */
export function inPoseOrder(sprites) {
  const get = (name) =>
    name === RECORDED_BLANK
      ? bitmapFile(`sprites/${RECORDED_BLANK}`)
      : sprites instanceof Map
        ? sprites.get(name)
        : sprites[name];

  return RECORDED_SPRITE_FILES.map(get);
}

/** The game's artwork, as it ships. */
export function loadRuntimeArtwork() {
  return BUNDLED_ARTWORK;
}

/** A picture file under assets/graphics: a sprite as the game holds it, another picture as the build decodes it. */
export function bitmapFile(file) {
  if (file === `sprites/${RECORDED_BLANK}`) {
    return BLANK;
  }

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
