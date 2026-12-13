import { gzipSync } from 'node:zlib';
import { readImage, street } from './artwork/street-one.mjs';

// The PNG files are the editable source. Store each shared image once in the bundle.
export function compileStreetPictures() {
  const patch = street.entries.checkpoint.patch;
  const images = {};

  for (const profile of ['cga', 'ega']) {
    const background = readImage(street.images[profile], street.size);
    const replacement = readImage(patch.images[profile], patch);

    images[profile] = gzipSync(Buffer.concat([background, replacement]), { level: 9 }).toString(
      'base64',
    );
  }

  return {
    levels: street.levels,
    width: street.size.width,
    height: street.size.height,
    patch: { x: patch.x, y: patch.y, width: patch.width, height: patch.height },
    images,
  };
}
