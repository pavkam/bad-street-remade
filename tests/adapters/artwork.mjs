// Maps the embedded BMP images and the pose-name keyed sprites back to the global image numbering the pinned fixtures (actor-poses, asset-allocation) use.
import { readFileSync } from 'node:fs';
import { spriteFiles } from '../../dist/game/actors/sheets.js';
import {
  BUNDLED_ARTWORK,
  decodeBitmapDataUrl,
  decodeEmbeddedArtwork,
} from '../../dist/resources.js';

export function loadRuntimeBitmaps() {
  return {
    font: decodeBitmapDataUrl(BUNDLED_ARTWORK.font),
    sprites: Object.fromEntries(
      Object.entries(BUNDLED_ARTWORK.sprites).map(([name, url]) => [
        name,
        decodeBitmapDataUrl(url),
      ]),
    ),
    splash: decodeBitmapDataUrl(BUNDLED_ARTWORK.splash),
    title: {
      cga: decodeBitmapDataUrl(BUNDLED_ARTWORK.title.cga),
      ega: decodeBitmapDataUrl(BUNDLED_ARTWORK.title.ega),
    },
  };
}

/**
 * Test adapter: the sprites (a Map or a record by image name) in the order of the poses, which is
 * the global image number the renderer and the pinned fixtures use.
 */
export function inPoseOrder(sprites) {
  const get = (name) => (sprites instanceof Map ? sprites.get(name) : sprites[name]);

  return spriteFiles.map(get);
}

export function loadRuntimeArtwork() {
  return decodeEmbeddedArtwork(BUNDLED_ARTWORK);
}

export function embeddedBitmapFile(file) {
  return `data:image/bmp;base64,${readFileSync(`assets/graphics/${file}`).toString('base64')}`;
}
