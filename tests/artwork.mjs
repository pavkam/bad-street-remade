import { readFileSync } from 'node:fs';
import { BUNDLED_ARTWORK, decodeBitmapDataUrl, decodeEmbeddedArtwork } from '../dist/resources.js';

export function loadRuntimeBitmaps() {
  return {
    tiles: BUNDLED_ARTWORK.tiles.map(decodeBitmapDataUrl),
    sprites: BUNDLED_ARTWORK.sprites.map(decodeBitmapDataUrl),
    splash: decodeBitmapDataUrl(BUNDLED_ARTWORK.splash),
    intro: decodeBitmapDataUrl(BUNDLED_ARTWORK.intro),
  };
}

export function loadRuntimeArtwork() {
  return decodeEmbeddedArtwork(BUNDLED_ARTWORK);
}

export function embeddedBitmapFile(file) {
  return `data:image/bmp;base64,${readFileSync(`assets/graphics/${file}`).toString('base64')}`;
}
