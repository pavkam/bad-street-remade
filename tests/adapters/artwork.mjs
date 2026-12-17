// Maps the pose-name keyed sprites back to the global image numbering the pinned fixtures (actor-poses, asset-allocation) use.
import { readFileSync } from 'node:fs';
import { RECORDED_SPRITE_FILES } from './recorded/pose-numbers.mjs';
import { ORIGINAL_ARTWORK } from './original-artwork.mjs';
import { decodeIndexedPng } from '../../tools/build/indexed-png.mjs';
import { bitmapOf } from '../../dist/rendering/drawing.js';
import { LEGACY_SPRITE_PALETTE, legacySprite } from './legacy-sprites.mjs';

/** The 1 x 1 picture the recordings gave every pose that draws nothing; the game has none. */
const RECORDED_BLANK = 'blank';

/**
 * Test adapter: the sprites (a Map or a record by image name) in the order of the poses, which is
 * the global image number the renderer and the pinned fixtures use.
 */
export function inPoseOrder(sprites) {
  const get = (name) =>
    name === RECORDED_BLANK
      ? bitmapFile(`sprites/${RECORDED_BLANK}`)
      : sprites instanceof Map
        ? legacySprite(sprites.get(name))
        : legacySprite(sprites[name]);

  return RECORDED_SPRITE_FILES.map(get);
}

/** The game's artwork as the pinned pictures were made with it: its streets the original ones. */
export function loadRuntimeArtwork() {
  return ORIGINAL_ARTWORK;
}

/** A picture file under assets/graphics, decoded as the build decodes it. */
export function bitmapFile(file) {
  if (file === `sprites/${RECORDED_BLANK}`) {
    return { width: 1, height: 1, pixels: Uint8Array.of(0), palette: LEGACY_SPRITE_PALETTE };
  }

  // The sprites the pins name are the original's (the game ships them repainted).
  const path = file.startsWith('sprites/')
    ? `tests/assets/original-sprites/${file.slice('sprites/'.length).replace(/\.png$/, '')}.png`
    : `assets/graphics/${file.replace(/\.png$/, '')}.png`;
  const picture = decodeIndexedPng(readFileSync(path), file);

  return file.startsWith('sprites/') ? legacySprite(picture) : picture;
}

/** A picture file as the game holds it: each pixel the colour the file gives its number, the file's transparent number a hole. */
export function fileBitmap(path) {
  const { width, height, pixels, palette, transparent } = decodeIndexedPng(
    readFileSync(path),
    path,
  );

  return bitmapOf(width, height, pixels, palette, transparent);
}
