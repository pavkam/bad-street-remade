import assert from 'node:assert/strict';
import { readFileSync, writeFileSync } from 'node:fs';
import { decodeIndexedPng, encodeIndexedPng } from '../indexed-png.mjs';
import { gamePalette } from '../game-palette.mjs';

const directory = new URL('../../assets/graphics/panoramas/', import.meta.url);
export const street = JSON.parse(readFileSync(new URL('grey-stoops.json', directory)));
const palette = await gamePalette(new URL('../../', import.meta.url).pathname);

/** The pixels of a panorama picture: the game's palette indices, row by row. */
export function readImage(filename, bounds) {
  const { width, height, pixels } = decodeIndexedPng(
    new Uint8Array(readFileSync(new URL(filename, directory))),
    filename,
  );

  assert.equal(width, bounds.width, filename);
  assert.equal(height, bounds.height, filename);

  return Buffer.from(pixels);
}

export function writeImage(filename, width, height, pixels) {
  writeFileSync(
    new URL(filename, directory),
    encodeIndexedPng({ width, height, pixels: new Uint8Array(pixels), palette }),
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
