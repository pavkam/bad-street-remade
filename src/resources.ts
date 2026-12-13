import spriteArtwork from 'badstr:actor-artwork';
import { ARTWORK_COUNTS } from './data/artwork.js';
import { requiredAt } from './game/encoding.js';

// HUD and interface glyphs use individual source bitmaps.
import glyph0 from '../assets/graphics/glyphs/blank.bmp';
import glyph1 from '../assets/graphics/glyphs/digit-0.bmp';
import glyph2 from '../assets/graphics/glyphs/digit-1.bmp';
import glyph3 from '../assets/graphics/glyphs/digit-2.bmp';
import glyph4 from '../assets/graphics/glyphs/digit-3.bmp';
import glyph5 from '../assets/graphics/glyphs/digit-4.bmp';
import glyph6 from '../assets/graphics/glyphs/digit-5.bmp';
import glyph7 from '../assets/graphics/glyphs/digit-6.bmp';
import glyph8 from '../assets/graphics/glyphs/digit-7.bmp';
import glyph9 from '../assets/graphics/glyphs/digit-8.bmp';
import glyph10 from '../assets/graphics/glyphs/digit-9.bmp';
import glyph11 from '../assets/graphics/interface/stamina-body.bmp';
import glyph12 from '../assets/graphics/interface/stamina-end.bmp';
import glyph13 from '../assets/graphics/interface/life-mark.bmp';
import glyph14 from '../assets/graphics/interface/life-end.bmp';
import glyph15 from '../assets/graphics/interface/mark-015.bmp';
import glyph16 from '../assets/graphics/interface/mark-016.bmp';
import glyph17 from '../assets/graphics/interface/mark-017.bmp';
import glyph18 from '../assets/graphics/glyphs/upper-a.bmp';
import glyph19 from '../assets/graphics/glyphs/upper-b.bmp';
import glyph20 from '../assets/graphics/glyphs/upper-c.bmp';
import glyph21 from '../assets/graphics/glyphs/upper-d.bmp';
import glyph22 from '../assets/graphics/glyphs/upper-e.bmp';
import glyph23 from '../assets/graphics/glyphs/upper-f.bmp';
import glyph24 from '../assets/graphics/glyphs/upper-g.bmp';
import glyph25 from '../assets/graphics/glyphs/upper-h.bmp';
import glyph26 from '../assets/graphics/glyphs/upper-i.bmp';
import glyph27 from '../assets/graphics/glyphs/upper-j.bmp';
import glyph28 from '../assets/graphics/glyphs/upper-k.bmp';
import glyph29 from '../assets/graphics/glyphs/upper-l.bmp';
import glyph30 from '../assets/graphics/glyphs/upper-m.bmp';
import glyph31 from '../assets/graphics/glyphs/upper-n.bmp';
import glyph32 from '../assets/graphics/glyphs/upper-o.bmp';
import glyph33 from '../assets/graphics/glyphs/upper-p.bmp';
import glyph34 from '../assets/graphics/glyphs/upper-q.bmp';
import glyph35 from '../assets/graphics/glyphs/upper-r.bmp';
import glyph36 from '../assets/graphics/glyphs/upper-s.bmp';
import glyph37 from '../assets/graphics/glyphs/upper-t.bmp';
import glyph38 from '../assets/graphics/glyphs/upper-u.bmp';
import glyph39 from '../assets/graphics/glyphs/upper-v.bmp';
import glyph40 from '../assets/graphics/glyphs/upper-w.bmp';
import glyph41 from '../assets/graphics/glyphs/upper-x.bmp';
import glyph42 from '../assets/graphics/glyphs/upper-y.bmp';
import glyph43 from '../assets/graphics/glyphs/upper-z.bmp';
import glyph44 from '../assets/graphics/interface/mark-044.bmp';
import glyph45 from '../assets/graphics/interface/mark-045.bmp';
import glyph46 from '../assets/graphics/interface/mark-046.bmp';
import glyph47 from '../assets/graphics/interface/mark-047.bmp';
import glyph48 from '../assets/graphics/interface/mark-048.bmp';
import glyph49 from '../assets/graphics/interface/mark-049.bmp';
import glyph50 from '../assets/graphics/interface/mark-050.bmp';
import glyph51 from '../assets/graphics/interface/mark-051.bmp';
import glyph52 from '../assets/graphics/interface/mark-052.bmp';
import glyph53 from '../assets/graphics/interface/mark-053.bmp';
import glyph54 from '../assets/graphics/interface/mark-054.bmp';
import glyph55 from '../assets/graphics/interface/mark-055.bmp';
import glyph56 from '../assets/graphics/interface/mark-056.bmp';
import glyph57 from '../assets/graphics/interface/mark-057.bmp';
import glyph58 from '../assets/graphics/interface/mark-058.bmp';
import glyph59 from '../assets/graphics/interface/mark-059.bmp';
import glyph60 from '../assets/graphics/interface/mark-060.bmp';
import glyph61 from '../assets/graphics/interface/mark-061.bmp';
import glyph62 from '../assets/graphics/interface/mark-062.bmp';
import glyph63 from '../assets/graphics/interface/mark-063.bmp';
import glyph64 from '../assets/graphics/interface/mark-064.bmp';
import glyph65 from '../assets/graphics/interface/mark-065.bmp';
import glyph66 from '../assets/graphics/interface/mark-066.bmp';
import glyph67 from '../assets/graphics/interface/mark-067.bmp';
import glyph68 from '../assets/graphics/interface/mark-068.bmp';
import glyph69 from '../assets/graphics/interface/mark-069.bmp';
import glyph70 from '../assets/graphics/interface/mark-070.bmp';
import glyph71 from '../assets/graphics/interface/mark-071.bmp';
import glyph72 from '../assets/graphics/interface/mark-072.bmp';
import glyph73 from '../assets/graphics/interface/mark-073.bmp';
import glyph74 from '../assets/graphics/interface/mark-074.bmp';
import glyph75 from '../assets/graphics/interface/mark-075.bmp';
import splash0 from '../assets/graphics/splash.bmp';
import titleCga from '../assets/graphics/intro-cga.bmp';
import titleEga from '../assets/graphics/intro-ega.bmp';
import { CGA_RGB, ORIGINAL_EGA_PALETTE } from './game/rendering/video-format.js';
import type { GraphicsProfile } from './game/rendering/video-buffers.js';

export const BUNDLED_ARTWORK = {
  glyphs: [
    glyph0,
    glyph1,
    glyph2,
    glyph3,
    glyph4,
    glyph5,
    glyph6,
    glyph7,
    glyph8,
    glyph9,
    glyph10,
    glyph11,
    glyph12,
    glyph13,
    glyph14,
    glyph15,
    glyph16,
    glyph17,
    glyph18,
    glyph19,
    glyph20,
    glyph21,
    glyph22,
    glyph23,
    glyph24,
    glyph25,
    glyph26,
    glyph27,
    glyph28,
    glyph29,
    glyph30,
    glyph31,
    glyph32,
    glyph33,
    glyph34,
    glyph35,
    glyph36,
    glyph37,
    glyph38,
    glyph39,
    glyph40,
    glyph41,
    glyph42,
    glyph43,
    glyph44,
    glyph45,
    glyph46,
    glyph47,
    glyph48,
    glyph49,
    glyph50,
    glyph51,
    glyph52,
    glyph53,
    glyph54,
    glyph55,
    glyph56,
    glyph57,
    glyph58,
    glyph59,
    glyph60,
    glyph61,
    glyph62,
    glyph63,
    glyph64,
    glyph65,
    glyph66,
    glyph67,
    glyph68,
    glyph69,
    glyph70,
    glyph71,
    glyph72,
    glyph73,
    glyph74,
    glyph75,
  ],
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
  glyphs: readonly IndexedBitmap[];
  splash: Uint8Array;
  title: Readonly<Record<GraphicsProfile, IndexedBitmap>>;
  sprites: readonly IndexedBitmap[];
}

export interface EmbeddedArtwork {
  readonly glyphs: readonly string[];
  readonly sprites: readonly string[];
  readonly splash: string;
  readonly title: Readonly<Record<GraphicsProfile, string>>;
}
export interface ArtworkBitmaps {
  readonly glyphs: readonly Uint8Array[];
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

/** Decode each authored picture independently. */
export function decodeGameArtwork(assets: ArtworkBitmaps): GameArtwork {
  if (
    assets.glyphs.length !== ARTWORK_COUNTS.glyphs ||
    assets.sprites.length !== ARTWORK_COUNTS.sprites
  ) {
    throw new Error('Artwork is missing an image');
  }

  const glyphs = assets.glyphs.map((bytes) => {
    const bitmap = decodeIndexedBitmap(bytes);

    if (bitmap.width !== TILE_SIZE || bitmap.height !== TILE_SIZE || bitmap.palette.length !== 2) {
      throw new Error('Glyph dimensions/palette differ');
    }

    return bitmap;
  });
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
    glyphs: sources.glyphs.map(decodeBitmapDataUrl),
    splash: decodeBitmapDataUrl(sources.splash),
    title: {
      cga: decodeBitmapDataUrl(sources.title.cga),
      ega: decodeBitmapDataUrl(sources.title.ega),
    },
    sprites: sources.sprites.map(decodeBitmapDataUrl),
  });
}
