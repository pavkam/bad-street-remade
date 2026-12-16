// Maps the pose-name keyed sprites back to the global image numbering the pinned fixtures (actor-poses, asset-allocation) use.
import { readFileSync } from 'node:fs';
import { RECORDED_SPRITE_FILES } from './recorded/pose-numbers.mjs';
import { BUNDLED_ARTWORK } from '../../dist/resources.js';
import { decodeIndexedBitmap } from '../../tools/bitmap.mjs';
import { decodeIndexedPng } from '../../tools/indexed-png.mjs';
import { legacySprite } from './legacy-sprites.mjs';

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

export function loadRuntimeArtwork() {
  return BUNDLED_ARTWORK;
}

/** A picture file under assets/graphics, decoded as the build decodes it. */
export function bitmapFile(file) {
  if (file === `sprites/${RECORDED_BLANK}`) {
    return decodeIndexedBitmap(readFileSync(`tests/fixtures/${RECORDED_BLANK}.bmp`), file);
  }

  const picture = decodeIndexedPng(
    readFileSync(`assets/graphics/${file.replace(/\.png$/, '')}.png`),
    file,
  );

  return file.startsWith('sprites/') ? legacySprite(picture) : picture;
}
