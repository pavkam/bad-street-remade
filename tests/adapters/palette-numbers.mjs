// The game's sixteen colours by palette number, for the tests that hash a picture as numbers. Light red
// has two numbers (8 and 10); the pictures use 10, and so does this table. Transparent pixels use index 255.
import { colourOf, SCREEN_COLOURS } from '../../dist/rendering/colour.js';

export const PALETTE = [
  0x000000, 0xffffff, 0xaa0000, 0x00aaaa, 0xaa00aa, 0x00aa00, 0x0000aa, 0xffff55, 0xff5555,
  0xaa5500, 0xff5555, 0x555555, 0xaaaaaa, 0x55ff55, 0x5555ff, 0x55ffff,
];
const SECOND_LIGHT_RED = 8;
const TRANSPARENT_INDEX = 255;
const NUMBER_OF = new Map([[SCREEN_COLOURS.Transparent, TRANSPARENT_INDEX]]);

for (const [number, rgb] of PALETTE.entries()) {
  if (number !== SECOND_LIGHT_RED) {
    NUMBER_OF.set(colourOf(rgb), number);
  }
}

/** The palette number of one colour as the game holds it. */
export function paletteNumber(colour) {
  const number = NUMBER_OF.get(colour);

  if (number === undefined) {
    throw new RangeError(`The colour ${colour.toString(16)} has no palette number`);
  }

  return number;
}

/** The palette number of each pixel of `pixels` (colours as the game holds them). */
export function paletteNumbers(pixels) {
  const numbers = new Uint8Array(pixels.length);

  for (const [at, colour] of pixels.entries()) {
    const number = NUMBER_OF.get(colour);

    if (number === undefined) {
      throw new RangeError(
        `The colour ${colour.toString(16)} at ${String(at)} has no palette number`,
      );
    }

    numbers[at] = number;
  }

  return numbers;
}

/** A picture the game holds, with the numbers of the recordings instead of colours. */
export function recordedPicture({ width, height, pixels }) {
  return { width, height, pixels: paletteNumbers(pixels) };
}
