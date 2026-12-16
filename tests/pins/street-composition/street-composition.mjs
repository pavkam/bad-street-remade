// Serves street-composition.json: the composed street picture per entry and scroll column.
import { createHash } from 'node:crypto';
import { recordedPanorama } from '../../adapters/recorded/recorded-panoramas.mjs';
import { pixelAt } from '../../adapters/engine-views.mjs';
import { fileColours } from '../../../tools/artwork/png-image.mjs';
import { RECORDED_HALF } from '../../graphics.mjs';

/** Every pixel of a street picture, left to right and top to bottom, however it is stored. */
export function composedPixels(picture) {
  const pixels = new Uint8Array(picture.width * picture.height);

  for (let y = 0; y < picture.height; y++) {
    for (let x = 0; x < picture.width; x++) {
      pixels[y * picture.width + x] = pixelAt(picture, x, y);
    }
  }

  return pixels;
}

/** The picture each street (and the one five places later) draws. */
const PICTURES = [
  'grey-stoops',
  'brick-rowhouses',
  'park-fence',
  'brick-shopfronts',
  'poster-walls',
];

export function streetHashes() {
  const hashes = {};

  for (let level = 1; level <= 10; level++) {
    for (let checkpoint = 0; checkpoint < 3; checkpoint++) {
      const picture = recordedPanorama(PICTURES[(level - 1) % 5], checkpoint);

      if (picture) {
        hashes[`${level}/${RECORDED_HALF}/${checkpoint}`] = [
          picture.width,
          picture.height,
          createHash('sha256')
            .update(fileColours(composedPixels(picture)))
            .digest('hex'),
        ];
      }
    }
  }

  return hashes;
}
