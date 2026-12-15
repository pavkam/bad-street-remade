// Maps the pose-name keyed sprites back to the global image numbering the pinned fixtures (actor-poses, asset-allocation) use.
import { readFileSync } from 'node:fs';
import { RECORDED_SPRITE_FILES } from './recorded/pose-numbers.mjs';
import { BUNDLED_ARTWORK } from '../../dist/resources.js';
import { decodeIndexedBitmap } from '../../tools/bitmap.mjs';

/**
 * Test adapter: the sprites (a Map or a record by image name) in the order of the poses, which is
 * the global image number the renderer and the pinned fixtures use.
 */
export function inPoseOrder(sprites) {
  const get = (name) => (sprites instanceof Map ? sprites.get(name) : sprites[name]);

  return RECORDED_SPRITE_FILES.map(get);
}

export function loadRuntimeArtwork() {
  return BUNDLED_ARTWORK;
}

/** A picture file under assets/graphics, decoded as the build decodes it. */
export function bitmapFile(file) {
  return decodeIndexedBitmap(readFileSync(`assets/graphics/${file}`), file);
}
