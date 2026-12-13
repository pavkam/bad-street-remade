import assert from 'node:assert/strict';
import { readFileSync, writeFileSync } from 'node:fs';
import utils from 'playwright-core/lib/utilsBundle';

const directory = new URL('../../assets/graphics/panoramas/', import.meta.url);
export const street = JSON.parse(readFileSync(new URL('street-01.json', directory)));
export const rgb = [
  0x000000, 0x0000aa, 0x00aa00, 0x00aaaa, 0xaa0000, 0xaa00aa, 0xaa5500, 0xaaaaaa, 0x555555,
  0x5555ff, 0x55ff55, 0x55ffff, 0xff5555, 0xff55ff, 0xffff55, 0xffffff,
];

// Work in visible RGBI colors. Two EGA palette slots may display the same RGB.
export function readImage(filename, bounds) {
  const { width, height, data } = utils.PNG.sync.read(readFileSync(new URL(filename, directory)));
  assert.equal(width, bounds.width, filename);
  assert.equal(height, bounds.height, filename);
  const pixels = Buffer.alloc(width * height);
  for (let i = 0; i < pixels.length; i++) {
    const color = rgb.indexOf(data.readUIntBE(i * 4, 3));
    assert.ok(
      color >= 0 && data[i * 4 + 3] === 255,
      `Unexpected pixel at ${filename} ${i % width},${Math.floor(i / width)}`,
    );
    pixels[i] = color;
  }
  return pixels;
}

export function writeImage(filename, width, height, pixels) {
  const data = Buffer.alloc(width * height * 4, 255);
  for (let i = 0; i < pixels.length; i++) {
    data.writeUIntBE(rgb[pixels[i]], i * 4, 3);
  }
  writeFileSync(
    new URL(filename, directory),
    utils.PNG.sync.write({ width, height, data }, { colorType: 2 }),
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

export function readStreet(profile, entry) {
  const pixels = readImage(street.images[profile], street.size);
  if (entry.patch) {
    const patch = entry.patch;
    const overlay = readImage(patch.images[profile], patch);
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
