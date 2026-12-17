import assert from 'node:assert/strict';
import { readFileSync, writeFileSync } from 'node:fs';
import { decodeIndexedPng, encodeIndexedPng } from '../build/indexed-png.mjs';

// The extraction tools make and check the original pictures, kept as recorded in the tests.
const directory = new URL('../../tests/assets/original-panoramas/', import.meta.url);
export const street = JSON.parse(readFileSync(new URL('grey-stoops.json', directory)));
// The sixteen colours in the order the DOS pictures and the reference run number them.
const FILE_RGB = [
  0x000000, 0x0000aa, 0x00aa00, 0x00aaaa, 0xaa0000, 0xaa00aa, 0xaa5500, 0xaaaaaa, 0x555555,
  0x5555ff, 0x55ff55, 0x55ffff, 0xff5555, 0xff55ff, 0xffff55, 0xffffff,
];
// The same colours as the extracted pictures number them (what the reference run calls 0 is black,
// 1 white, ...); light red has two numbers, which the DOS pictures tell apart.
const GAME_RGB = [
  0x000000, 0xffffff, 0xaa0000, 0x00aaaa, 0xaa00aa, 0x00aa00, 0x0000aa, 0xffff55, 0xff5555,
  0xaa5500, 0xff5555, 0x555555, 0xaaaaaa, 0x55ff55, 0x5555ff, 0x55ffff,
];

/** The numbers of a panorama picture (in `from`, the shipped folder by default), row by row. */
export function readImage(filename, bounds, from = directory) {
  const { width, height, pixels } = decodeIndexedPng(
    new Uint8Array(readFileSync(new URL(filename, from))),
    filename,
  );

  assert.equal(width, bounds.width, filename);
  assert.equal(height, bounds.height, filename);

  return Buffer.from(pixels);
}

/**
 * The original's own numbering of a picture's colours (the order the DOS pictures and the reference
 * run give them: black, blue, green, ...), for comparing a panorama picture with what the original
 * drew. A game colour shown twice (the second light red) is the one file colour.
 */
export function fileColours(pixels) {
  return Buffer.from(Uint8Array.from(pixels, (pixel) => FILE_RGB.indexOf(GAME_RGB[pixel])));
}

/** The game's index of each colour of the original's numbering: the first slot that shows it. */
export function gameIndices(pixels) {
  return Buffer.from(Uint8Array.from(pixels, (pixel) => GAME_RGB.indexOf(FILE_RGB[pixel])));
}

export function writeImage(filename, width, height, pixels) {
  writeFileSync(
    new URL(filename, directory),
    encodeIndexedPng({ width, height, pixels: new Uint8Array(pixels), palette: GAME_RGB }),
  );
}

export function crop(pixels, stride, x, y, width, height) {
  const result = Buffer.alloc(width * height);
  for (let row = 0; row < height; row++) {
    const start = (row + y) * stride + x;
    result.set(pixels.subarray(start, start + width), row * width);
  }
  return result;
}

export function readStreet(entry) {
  const pixels = readImage(street.image, street.size);
  if (entry.patch) {
    const patch = entry.patch;
    const overlay = readImage(patch.image, patch);
    for (let row = 0; row < patch.height; row++) {
      pixels.set(
        overlay.subarray(row * patch.width, (row + 1) * patch.width),
        (row + patch.y) * street.size.width + patch.x,
      );
    }
  }
  return pixels;
}
// At entry the original scrolls the previous presentation off the left edge.
// It advances eight displayed pixels per new world column, including during prefill.
export function project(pixels, entry, column, carryIn) {
  const { width, height } = street.viewport;
  const advance = (column - entry.firstColumn) * street.columnWidth;
  const retained = Math.max(0, width - advance);
  const left = column * street.columnWidth - width;
  const result = Buffer.alloc(width * height);
  for (let y = 0; y < height; y++) {
    if (retained) {
      result.set(carryIn.subarray(y * width + advance, (y + 1) * width), y * width);
    }
    const start = y * street.size.width + left + retained;
    result.set(pixels.subarray(start, start + width - retained), y * width + retained);
  }
  return result;
}
