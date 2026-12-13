import { readFileSync } from 'node:fs';

const { images: ARTWORK_FILES } = JSON.parse(readFileSync('analysis/artwork.json', 'utf8'));

import { decodeGameArtwork } from '../dist/resources.js';

/** Read the same checked-in BMPs that static bundler imports embed in the app. */
export function loadRuntimeBitmaps() {
  const read = (file) => new Uint8Array(readFileSync(`assets/graphics/${file}`));

  return {
    tiles: ARTWORK_FILES.tiles.map(read),
    sprites: ARTWORK_FILES.sprites.map(read),
    splash: read(ARTWORK_FILES.splash),
    intro: read(ARTWORK_FILES.intro),
  };
}

export function loadEmbeddedArtwork() {
  const bitmaps = loadRuntimeBitmaps();
  const embedded = (bytes) => `data:image/bmp;base64,${Buffer.from(bytes).toString('base64')}`;

  return {
    tiles: bitmaps.tiles.map(embedded),
    sprites: bitmaps.sprites.map(embedded),
    splash: embedded(bitmaps.splash),
    intro: embedded(bitmaps.intro),
  };
}

/** Original packed pixels are reconstructed only at the existing raster format boundary. */
export function loadRuntimeArtwork() {
  return decodeGameArtwork(loadRuntimeBitmaps());
}
