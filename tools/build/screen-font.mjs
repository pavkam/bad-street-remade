import { GlobalFonts, createCanvas } from '@napi-rs/canvas';
import { readFile } from 'node:fs/promises';
import { join } from 'node:path';
import { PictureError } from './indexed-png.mjs';

const FILE = 'assets/fonts/press-start-2p-latin.woff2';
const SIZE = 8;
const HALF_OPAQUE = 128;
// Press Start 2P has seven ink columns and no italic face. Shift the top three
// rows of letters and digits one pixel right. Keep full-width marks upright.
const SLANTED_ROWS = 3;

/** Draw the standard face once for both the browser and the Node renderer. */
export async function screenGlyphs(root, characters) {
  const key = GlobalFonts.register(await readFile(join(root, FILE)), 'Press Start 2P');

  if (!key) {
    throw new PictureError(FILE, 'Cannot load the screen font');
  }

  try {
    const context = createCanvas(SIZE, SIZE).getContext('2d');

    context.font = `${SIZE}px "Press Start 2P"`;

    return Array.from(characters, (character) => {
      context.clearRect(0, 0, SIZE, SIZE);
      context.fillText(character, 0, SIZE);
      const { data } = context.getImageData(0, 0, SIZE, SIZE);
      const pixels = new Uint8Array(SIZE * SIZE);
      const italic = /[A-Z0-9?]/.test(character);

      for (let at = 0; at < pixels.length; at++) {
        if (data[at * 4 + 3] >= HALF_OPAQUE) {
          const shift = italic && at < SLANTED_ROWS * SIZE;

          if (shift && at % SIZE === SIZE - 1) {
            throw new PictureError(FILE, `No room to slant ${character}`);
          }

          pixels[at + Number(shift)] = 1;
        }
      }

      return { width: SIZE, height: SIZE, pixels, colours: [0, 0xffffff], transparent: 0 };
    });
  } finally {
    GlobalFonts.remove(key);
  }
}
