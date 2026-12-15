// Serves street-composition.json: the composed street picture per entry and scroll column.
import { createHash } from 'node:crypto';
import { getStreetPicture } from '../../../dist/game/rendering/scene/street-pictures.js';

/** Every pixel of a street picture, left to right and top to bottom, however it is stored. */
export function composedPixels(picture) {
  const pixels = new Uint8Array(picture.width * picture.height);

  for (let y = 0; y < picture.height; y++) {
    for (let x = 0; x < picture.width; x++) {
      pixels[y * picture.width + x] = picture.pixelAt(x, y);
    }
  }

  return pixels;
}

export function streetHashes() {
  const hashes = {};

  for (let level = 1; level <= 10; level++) {
    for (const profile of ['cga', 'ega']) {
      for (let checkpoint = 0; checkpoint < 3; checkpoint++) {
        const picture = getStreetPicture(level, checkpoint, profile);

        if (picture) {
          hashes[`${level}/${profile}/${checkpoint}`] = [
            picture.width,
            picture.height,
            createHash('sha256').update(composedPixels(picture)).digest('hex'),
          ];
        }
      }
    }
  }

  return hashes;
}
