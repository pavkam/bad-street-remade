import spriteArtwork from 'badstr:actor-artwork';
import { ARTWORK_COUNTS } from './data/artwork.js';
import { FONT_GLYPH_COUNT, FONT_SHEET_COLUMNS } from './data/font.js';
import { requiredAt } from './game/encoding.js';

import fontSheet from '../assets/graphics/font.bmp';
import splash0 from '../assets/graphics/splash.bmp';
import titleCga from '../assets/graphics/title-cga.bmp';
import titleEga from '../assets/graphics/title-ega.bmp';
import { CGA_RGB, ORIGINAL_EGA_PALETTE } from './game/rendering/video-format.js';
import type { GraphicsProfile } from './game/rendering/video-buffers.js';

export const BUNDLED_ARTWORK = {
  font: fontSheet,
  sprites: spriteArtwork,
  splash: splash0,
  title: { cga: titleCga, ega: titleEga },
} satisfies EmbeddedArtwork;

export interface IndexedBitmap {
  readonly width: number;
  readonly height: number;
  readonly pixels: Uint8Array;
  readonly palette: readonly number[];
}

const FILE_HEADER_BYTES = 14;
const INFO_HEADER_BYTES = 40;
const PALETTE_ENTRY_BYTES = 4;
const BITS_PER_PIXEL = 8;

/** Read our uncompressed indexed BMP assets without color conversion losing palette indices. */
export function decodeIndexedBitmap(bytes: Uint8Array): IndexedBitmap {
  if (bytes.length < FILE_HEADER_BYTES + INFO_HEADER_BYTES) {
    throw new Error('Truncated bitmap header');
  }

  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  const pixelOffset = view.getUint32(10, true);
  const headerSize = view.getUint32(14, true);
  const width = view.getInt32(18, true);
  const signedHeight = view.getInt32(22, true);
  const height = Math.abs(signedHeight);
  const colorCount = view.getUint32(46, true);
  const stride = Math.ceil(width / PALETTE_ENTRY_BYTES) * PALETTE_ENTRY_BYTES;
  const paletteEnd = FILE_HEADER_BYTES + headerSize + colorCount * PALETTE_ENTRY_BYTES;

  if (
    view.getUint16(0, true) !== 0x4d42 ||
    view.getUint32(2, true) !== bytes.length ||
    headerSize !== INFO_HEADER_BYTES ||
    view.getUint16(26, true) !== 1 ||
    view.getUint16(28, true) !== BITS_PER_PIXEL ||
    view.getUint32(30, true) !== 0 ||
    width <= 0 ||
    height === 0 ||
    colorCount === 0 ||
    colorCount > 256 ||
    pixelOffset < paletteEnd ||
    pixelOffset > bytes.length ||
    stride * height > bytes.length - pixelOffset
  ) {
    throw new Error('Unsupported or damaged indexed bitmap');
  }

  const palette = Array.from(
    { length: colorCount },
    (_, index) =>
      view.getUint32(FILE_HEADER_BYTES + headerSize + index * PALETTE_ENTRY_BYTES, true) & 0xffffff,
  );
  const pixels = new Uint8Array(width * height);

  for (let y = 0; y < height; y++) {
    const sourceY = signedHeight < 0 ? y : height - y - 1;
    const row = bytes.subarray(
      pixelOffset + sourceY * stride,
      pixelOffset + sourceY * stride + width,
    );

    if (row.some((index) => index >= colorCount)) {
      throw new Error('Bitmap pixel refers to a missing palette color');
    }

    pixels.set(row, y * width);
  }

  return { width, height, pixels, palette };
}

/** Bundler imports are data URLs, so startup needs no separate image fetch. */
export function decodeBitmapDataUrl(url: string): Uint8Array<ArrayBuffer> {
  const match = /^data:image\/(?:bmp|x-ms-bmp);base64,([A-Za-z0-9+/=]+)$/.exec(url);

  if (!match) {
    throw new Error('Expected an embedded BMP asset');
  }

  return Uint8Array.from(atob(requiredAt(match, 1)), (character) => character.charCodeAt(0));
}

/** Shared character, interface and sprite pictures in their visible pixel order. */
export interface GameArtwork {
  /** One 8 × 8 picture per font tile code. */
  glyphs: readonly IndexedBitmap[];
  splash: Uint8Array;
  title: Readonly<Record<GraphicsProfile, IndexedBitmap>>;
  sprites: readonly IndexedBitmap[];
}

export interface EmbeddedArtwork {
  readonly font: string;
  readonly sprites: readonly string[];
  readonly splash: string;
  readonly title: Readonly<Record<GraphicsProfile, string>>;
}
export interface ArtworkBitmaps {
  readonly font: Uint8Array;
  readonly sprites: readonly Uint8Array[];
  readonly splash: Uint8Array;
  readonly title: Readonly<Record<GraphicsProfile, Uint8Array>>;
}
const TILE_SIZE = 8;

function pixel(bitmap: IndexedBitmap, x: number, y: number): number {
  return requiredAt(bitmap.pixels, y * bitmap.width + x);
}

function splashPixels(bitmap: IndexedBitmap): Uint8Array {
  const result = new Uint8Array(16384);

  for (let y = 0; y < bitmap.height; y++) {
    for (let x = 0; x < bitmap.width; x++) {
      const color = pixel(bitmap, x, y);

      if (color > 1) {
        throw new Error('Splash artwork must be monochrome');
      }

      const offset = Math.floor(y / 2) * 80 + (y % 2) * 8192 + Math.floor(x / 8);

      result[offset] = requiredAt(result, offset) | (color << (7 - (x % 8)));
    }
  }

  return result;
}

function titlePicture(source: Uint8Array, profile: GraphicsProfile): IndexedBitmap {
  const picture = decodeIndexedBitmap(source);

  if (picture.width !== 320 || picture.height !== 200) {
    throw new Error('The title picture must be 320 × 200');
  }

  const palette =
    profile === 'cga'
      ? [0, 3, 5, 7].map((index) => requiredAt(CGA_RGB, index))
      : ORIGINAL_EGA_PALETTE.map((entry) => requiredAt(CGA_RGB, (entry & 7) | ((entry >>> 1) & 8)));
  const inks = picture.palette.map((rgb, index) => {
    if (palette[index] === rgb) {
      return index;
    }

    const ink = palette.findIndex((color) => color === rgb);

    if (ink < 0) {
      throw new Error(`The title picture contains a color outside the ${profile} palette`);
    }

    return ink;
  });

  return { ...picture, palette, pixels: picture.pixels.map((pixel) => requiredAt(inks, pixel)) };
}

/** Cut the font sheet into one picture per tile code, left to right and top to bottom. */
function fontGlyphs(sheet: IndexedBitmap): IndexedBitmap[] {
  const rows = Math.ceil(FONT_GLYPH_COUNT / FONT_SHEET_COLUMNS);

  if (
    sheet.width !== FONT_SHEET_COLUMNS * TILE_SIZE ||
    sheet.height !== rows * TILE_SIZE ||
    sheet.palette.length !== 2
  ) {
    throw new Error('Font sheet dimensions/palette differ');
  }

  return Array.from({ length: FONT_GLYPH_COUNT }, (_, tile) => {
    const left = (tile % FONT_SHEET_COLUMNS) * TILE_SIZE;
    const top = Math.floor(tile / FONT_SHEET_COLUMNS) * TILE_SIZE;
    const pixels = new Uint8Array(TILE_SIZE * TILE_SIZE);

    for (let y = 0; y < TILE_SIZE; y++) {
      pixels.set(
        sheet.pixels.subarray(
          (top + y) * sheet.width + left,
          (top + y) * sheet.width + left + TILE_SIZE,
        ),
        y * TILE_SIZE,
      );
    }

    return { width: TILE_SIZE, height: TILE_SIZE, pixels, palette: sheet.palette };
  });
}

/** Decode each authored picture independently. */
export function decodeGameArtwork(assets: ArtworkBitmaps): GameArtwork {
  if (assets.sprites.length !== ARTWORK_COUNTS.sprites) {
    throw new Error('Artwork is missing an image');
  }

  const glyphs = fontGlyphs(decodeIndexedBitmap(assets.font));
  const sprites = assets.sprites.map((bytes) => {
    const bitmap = decodeIndexedBitmap(bytes);

    if (bitmap.palette.length !== 16) {
      throw new Error('Sprite palette differs');
    }

    return bitmap;
  });
  const splash = decodeIndexedBitmap(assets.splash);

  if (splash.width !== 640 || splash.height !== 200) {
    throw new Error('The publisher splash must be 640 × 200');
  }

  return {
    glyphs,
    sprites,
    splash: splashPixels(splash),
    title: {
      cga: titlePicture(assets.title.cga, 'cga'),
      ega: titlePicture(assets.title.ega, 'ega'),
    },
  };
}

export function decodeEmbeddedArtwork(sources: EmbeddedArtwork): GameArtwork {
  return decodeGameArtwork({
    font: decodeBitmapDataUrl(sources.font),
    splash: decodeBitmapDataUrl(sources.splash),
    title: {
      cga: decodeBitmapDataUrl(sources.title.cga),
      ega: decodeBitmapDataUrl(sources.title.ega),
    },
    sprites: sources.sprites.map(decodeBitmapDataUrl),
  });
}
