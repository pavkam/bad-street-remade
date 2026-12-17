// The colours of the game's pictures by the numbers the DOS recordings and the pinned pictures give
// them. The game draws colours; the recordings hold numbers: `recordedPicture` turns a picture the
// game shows back into the numbers, so that every hash recorded from DOS stays as it is. Light red
// has two numbers (8 and 10); the game's pictures use 10, and so does this table. A hole is 255.
import { colourOf, HOLE } from '../../../dist/game/rendering/drawing.js';

export const RECORDED_COLOURS = [
  0x000000, 0xffffff, 0xaa0000, 0x00aaaa, 0xaa00aa, 0x00aa00, 0x0000aa, 0xffff55, 0xff5555,
  0xaa5500, 0xff5555, 0x555555, 0xaaaaaa, 0x55ff55, 0x5555ff, 0x55ffff,
];
const SECOND_LIGHT_RED = 8;
const HOLE_NUMBER = 255;
const NUMBER_OF = new Map([[HOLE, HOLE_NUMBER]]);

for (const [number, rgb] of RECORDED_COLOURS.entries()) {
  if (number !== SECOND_LIGHT_RED) {
    NUMBER_OF.set(colourOf(rgb), number);
  }
}

/** The recorded number of one colour as the game holds it. */
export function recordedNumber(colour) {
  const number = NUMBER_OF.get(colour);

  if (number === undefined) {
    throw new RangeError(`The colour ${colour.toString(16)} has no recorded number`);
  }

  return number;
}

/** The recorded number of each pixel of `pixels` (colours as the game holds them). */
export function recordedNumbers(pixels) {
  const numbers = new Uint8Array(pixels.length);

  for (const [at, colour] of pixels.entries()) {
    const number = NUMBER_OF.get(colour);

    if (number === undefined) {
      throw new RangeError(
        `The colour ${colour.toString(16)} at ${String(at)} has no recorded number`,
      );
    }

    numbers[at] = number;
  }

  return numbers;
}

/** A picture the game holds, with the numbers of the recordings instead of colours. */
export function recordedPicture({ width, height, pixels }) {
  return { width, height, pixels: recordedNumbers(pixels) };
}
