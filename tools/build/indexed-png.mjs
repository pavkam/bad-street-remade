import { crc32, deflateSync, inflateSync } from 'node:zlib';

// One picture format for the whole game: an 8-bit indexed PNG. A pixel is its palette index, the file
// holds the colour of every index, and one index is transparent (a tRNS entry of alpha 0).
// Only what the game's pictures use is read: no interlacing, 8 bits per index, one image.

const SIGNATURE = Uint8Array.of(0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a);
const COLOUR_TYPE_INDEXED = 3;
const BIT_DEPTH = 8;
const COLOURS = 256;
const IHDR_BYTES = 13;
const CHUNK_OVERHEAD = 12;

/** A picture file's problem, with the file it is in. */
export class PictureError extends Error {
  constructor(file, reason) {
    super(`${file}: ${reason}`);
    this.name = 'PictureError';
  }
}

function chunk(type, data) {
  const bytes = new Uint8Array(CHUNK_OVERHEAD + data.length);
  const view = new DataView(bytes.buffer);

  view.setUint32(0, data.length);
  bytes.set(Buffer.from(type, 'latin1'), 4);
  bytes.set(data, 8);
  view.setUint32(8 + data.length, crc32(bytes.subarray(4, 8 + data.length)));

  return bytes;
}

/**
 * The PNG of a picture: `pixels` are palette indices, `palette` the 0xRRGGBB colour of each index
 * (at most 256), `transparent` the one index that draws nothing, if any.
 */
export function encodeIndexedPng({ width, height, pixels, palette, transparent }) {
  const header = new Uint8Array(IHDR_BYTES);
  const view = new DataView(header.buffer);

  view.setUint32(0, width);
  view.setUint32(4, height);
  header[8] = BIT_DEPTH;
  header[9] = COLOUR_TYPE_INDEXED;

  const rows = new Uint8Array(height * (width + 1));

  for (let y = 0; y < height; y++) {
    rows.set(pixels.subarray(y * width, (y + 1) * width), y * (width + 1) + 1);
  }

  const parts = [
    SIGNATURE,
    chunk('IHDR', header),
    chunk(
      'PLTE',
      Uint8Array.from(palette.flatMap((rgb) => [rgb >> 16, (rgb >> 8) & 255, rgb & 255])),
    ),
    ...(transparent === undefined
      ? []
      : [chunk('tRNS', new Uint8Array(transparent + 1).fill(255, 0, transparent))]),
    chunk('IDAT', deflateSync(rows, { level: 9 })),
    chunk('IEND', new Uint8Array(0)),
  ];

  return Buffer.concat(parts);
}

/** Undoes the PNG row filters of `data` (one filter byte, then `width` indices, per row). */
function unfilter(data, width, height, file) {
  const pixels = new Uint8Array(width * height);

  for (let y = 0; y < height; y++) {
    const filter = data[y * (width + 1)];

    for (let x = 0; x < width; x++) {
      const raw = data[y * (width + 1) + 1 + x];
      const left = x > 0 ? pixels[y * width + x - 1] : 0;
      const up = y > 0 ? pixels[(y - 1) * width + x] : 0;
      const upLeft = x > 0 && y > 0 ? pixels[(y - 1) * width + x - 1] : 0;
      let predicted;

      switch (filter) {
        case 0:
          predicted = 0;
          break;
        case 1:
          predicted = left;
          break;
        case 2:
          predicted = up;
          break;
        case 3:
          predicted = (left + up) >> 1;
          break;
        case 4: {
          const estimate = left + up - upLeft;
          const toLeft = Math.abs(estimate - left);
          const toUp = Math.abs(estimate - up);
          const toUpLeft = Math.abs(estimate - upLeft);

          predicted = toLeft <= toUp && toLeft <= toUpLeft ? left : toUp <= toUpLeft ? up : upLeft;
          break;
        }

        default:
          throw new PictureError(file, `Unknown PNG row filter ${String(filter)}`);
      }

      pixels[y * width + x] = (raw + predicted) & 255;
    }
  }

  return pixels;
}

/**
 * Reads an 8-bit indexed PNG: `{ width, height, pixels, palette, transparent }`, with the colour of
 * each index as 0xRRGGBB and the index a tRNS entry of alpha 0 makes transparent (undefined if none).
 */
export function decodeIndexedPng(bytes, file) {
  if (bytes.length < SIGNATURE.length || SIGNATURE.some((byte, at) => bytes[at] !== byte)) {
    throw new PictureError(file, 'Not a PNG file');
  }

  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  const data = [];
  let width = 0;
  let height = 0;
  let palette = [];
  let transparent;
  let at = SIGNATURE.length;

  while (at + CHUNK_OVERHEAD <= bytes.length) {
    const length = view.getUint32(at);
    const type = Buffer.from(bytes.subarray(at + 4, at + 8)).toString('latin1');
    const body = bytes.subarray(at + 8, at + 8 + length);

    if (type === 'IHDR') {
      width = view.getUint32(at + 8);
      height = view.getUint32(at + 12);

      if (
        body[8] !== BIT_DEPTH ||
        body[9] !== COLOUR_TYPE_INDEXED ||
        body[12] !== 0 ||
        width === 0 ||
        height === 0
      ) {
        throw new PictureError(file, 'A picture is an 8-bit indexed PNG without interlacing');
      }
    } else if (type === 'PLTE') {
      palette = Array.from({ length: Math.min(length / 3, COLOURS) }, (_, index) => {
        return (body[index * 3] << 16) | (body[index * 3 + 1] << 8) | body[index * 3 + 2];
      });
    } else if (type === 'tRNS') {
      const found = body.findIndex((alpha) => alpha === 0);

      transparent = found < 0 ? undefined : found;
    } else if (type === 'IDAT') {
      data.push(body);
    }

    at += CHUNK_OVERHEAD + length;
  }

  if (width === 0 || palette.length === 0 || data.length === 0) {
    throw new PictureError(file, 'Damaged PNG: no header, palette or pixels');
  }

  let rows;

  try {
    rows = inflateSync(Buffer.concat(data));
  } catch (error) {
    throw new PictureError(file, `Damaged PNG: ${error.message}`);
  }

  if (rows.length !== height * (width + 1)) {
    throw new PictureError(file, 'Damaged PNG: the pixels do not fill the picture');
  }

  const pixels = unfilter(rows, width, height, file);
  const largest = pixels.reduce((most, index) => Math.max(most, index), 0);

  if (largest >= palette.length) {
    throw new PictureError(
      file,
      `A pixel is index ${String(largest)}, the palette has ${String(palette.length)} colours`,
    );
  }

  return { width, height, pixels, palette, transparent };
}
