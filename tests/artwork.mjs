import { readFileSync } from 'node:fs';
import { BUNDLED_ARTWORK, decodeBitmapDataUrl, decodeEmbeddedArtwork } from '../dist/resources.js';

export function loadRuntimeBitmaps() {
  return {
    glyphs: BUNDLED_ARTWORK.glyphs.map(decodeBitmapDataUrl),
    sprites: BUNDLED_ARTWORK.sprites.map(decodeBitmapDataUrl),
    splash: decodeBitmapDataUrl(BUNDLED_ARTWORK.splash),
    title: {
      cga: decodeBitmapDataUrl(BUNDLED_ARTWORK.title.cga),
      ega: decodeBitmapDataUrl(BUNDLED_ARTWORK.title.ega),
    },
  };
}

export function loadRuntimeArtwork() {
  return decodeEmbeddedArtwork(BUNDLED_ARTWORK);
}

export function embeddedBitmapFile(file) {
  return `data:image/bmp;base64,${readFileSync(`assets/graphics/${file}`).toString('base64')}`;
}
