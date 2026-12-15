import spriteArtwork from 'badstr:actor-artwork';
import type { ActorFamily } from './game/actors/families.js';
import { spriteFiles } from './game/actors/sheets.js';
import {
  FONT_GLYPH_COUNT,
  FONT_SHEET_COLUMNS,
  FONT_SHEET_TILES,
  RULE_GLYPH_ROWS,
} from './game/ui/font.js';
import { requiredAt } from './game/encoding.js';

import fontSheet from '../assets/graphics/font.bmp';
import splash0 from '../assets/graphics/splash.bmp';
import titleCga from '../assets/graphics/title-cga.bmp';
import titleEga from '../assets/graphics/title-ega.bmp';
import { Screen } from './game/rendering/screen.js';
import { CGA_RGB, type DisplayProfile, EGA_RGB, Picture } from './game/rendering/video-format.js';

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

/** "BM" read as a little-endian 16-bit value. */
const BITMAP_MAGIC = 0x4d42;
const RGB_MASK = 0xffffff;
/** Byte offsets of the fields read from a Windows bitmap file and its 40-byte info header. */
const BMP = {
  signature: 0,
  fileSize: 2,
  pixelOffset: 10,
  headerSize: 14,
  width: 18,
  height: 22,
  planes: 26,
  bitsPerPixel: 28,
  compression: 30,
  colorCount: 46,
} as const;
const MAX_PALETTE_COLORS = 256;
const FILE_HEADER_BYTES = 14;
const INFO_HEADER_BYTES = 40;
const PALETTE_ENTRY_BYTES = 4;
const BITS_PER_PIXEL = 8;
/** An indexed bitmap holds one colour plane, uncompressed. */
const COLOR_PLANES = 1;
const NO_COMPRESSION = 0;

/** Read our uncompressed indexed BMP assets without color conversion losing palette indices. */
export function decodeIndexedBitmap(bytes: Uint8Array): IndexedBitmap {
  if (bytes.length < FILE_HEADER_BYTES + INFO_HEADER_BYTES) {
    throw new Error('Truncated bitmap header');
  }

  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  const pixelOffset = view.getUint32(BMP.pixelOffset, true);
  const headerSize = view.getUint32(BMP.headerSize, true);
  const width = view.getInt32(BMP.width, true);
  const signedHeight = view.getInt32(BMP.height, true);
  const height = Math.abs(signedHeight);
  const colorCount = view.getUint32(BMP.colorCount, true);
  const stride = Math.ceil(width / PALETTE_ENTRY_BYTES) * PALETTE_ENTRY_BYTES;
  const paletteEnd = FILE_HEADER_BYTES + headerSize + colorCount * PALETTE_ENTRY_BYTES;

  if (
    view.getUint16(BMP.signature, true) !== BITMAP_MAGIC ||
    view.getUint32(BMP.fileSize, true) !== bytes.length ||
    headerSize !== INFO_HEADER_BYTES ||
    view.getUint16(BMP.planes, true) !== COLOR_PLANES ||
    view.getUint16(BMP.bitsPerPixel, true) !== BITS_PER_PIXEL ||
    view.getUint32(BMP.compression, true) !== NO_COMPRESSION ||
    width <= 0 ||
    height === 0 ||
    colorCount === 0 ||
    colorCount > MAX_PALETTE_COLORS ||
    pixelOffset < paletteEnd ||
    pixelOffset > bytes.length ||
    stride * height > bytes.length - pixelOffset
  ) {
    throw new Error('Unsupported or damaged indexed bitmap');
  }

  const palette = Array.from(
    { length: colorCount },
    (_, index) =>
      view.getUint32(FILE_HEADER_BYTES + headerSize + index * PALETTE_ENTRY_BYTES, true) & RGB_MASK,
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
  const match = /^data:image\/(?:bmp|x-ms-bmp);base64,(?<base64>[A-Za-z0-9+/=]+)$/.exec(url)?.groups
    ?.base64;

  if (match === undefined) {
    throw new Error('Expected an embedded BMP asset');
  }

  return Uint8Array.from(atob(match), (character) => character.charCodeAt(0));
}

/** Shared character, interface and sprite pictures in their visible pixel order. */
export interface GameArtwork {
  /** One 8 × 8 picture per font tile code. */
  glyphs: readonly IndexedBitmap[];
  splash: Uint8Array;
  title: Readonly<Record<DisplayProfile, IndexedBitmap>>;
  /** Every pose's picture, by the pose's image name (`player/walk-wide.bmp`). */
  sprites: ReadonlyMap<string, IndexedBitmap>;
}

export interface EmbeddedArtwork {
  readonly font: string;
  /** Embedded pictures by image name. */
  readonly sprites: Readonly<Record<string, string>>;
  readonly splash: string;
  readonly title: Readonly<Record<DisplayProfile, string>>;
}
export interface ArtworkBitmaps {
  readonly font: Uint8Array;
  readonly sprites: Readonly<Record<string, Uint8Array>>;
  readonly splash: Uint8Array;
  readonly title: Readonly<Record<DisplayProfile, Uint8Array>>;
}
const TILE_SIZE = Screen.tileSize;
/** The authored picture sizes the decoder checks. */
const TITLE_PICTURE = { width: Picture.Width, height: Picture.Height } as const;
const SPLASH_PICTURE = { width: Picture.MonochromeWidth, height: Picture.Height } as const;
const SPRITE_PALETTE_COLORS = 16;
/** The four CGA colours the title picture's palette may use, as indices into the 16-colour table. */
const CGA_TITLE_COLORS = [0, 3, 5, 7] as const;

/** The monochrome splash as double-width pixels that are 0 (black) or 1 (white). */
function splashPixels(bitmap: IndexedBitmap): Uint8Array {
  if (bitmap.pixels.some((color) => color > 1)) {
    throw new Error('Splash artwork must be monochrome');
  }

  return Uint8Array.from(bitmap.pixels);
}

function titlePicture(source: Uint8Array, profile: DisplayProfile): IndexedBitmap {
  const picture = decodeIndexedBitmap(source);

  if (picture.width !== TITLE_PICTURE.width || picture.height !== TITLE_PICTURE.height) {
    throw new Error(
      `The title picture must be ${String(TITLE_PICTURE.width)} × ${String(TITLE_PICTURE.height)}`,
    );
  }

  // The palettes are looked up by colour index, which the picture's pixels are.
  const palette =
    profile === 'cga' ? CGA_TITLE_COLORS.map((index) => requiredAt(CGA_RGB, index)) : [...EGA_RGB];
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

/**
 * Cut the font sheet into one picture per tile code: each drawn glyph from its cell of the sheet
 * (see `FONT_SHEET_TILES`), the rule-drawn ones from their rows, and blank as an empty cell.
 */
function fontGlyphs(sheet: IndexedBitmap): IndexedBitmap[] {
  const rows = Math.ceil(FONT_SHEET_TILES.length / FONT_SHEET_COLUMNS);

  if (
    sheet.width !== FONT_SHEET_COLUMNS * TILE_SIZE ||
    sheet.height !== rows * TILE_SIZE ||
    sheet.palette.length !== 2
  ) {
    throw new Error('Font sheet dimensions/palette differ');
  }

  return Array.from({ length: FONT_GLYPH_COUNT }, (_, tile) => {
    const cell = FONT_SHEET_TILES.indexOf(tile);
    const left = (cell % FONT_SHEET_COLUMNS) * TILE_SIZE;
    const top = Math.floor(cell / FONT_SHEET_COLUMNS) * TILE_SIZE;
    const pixels = new Uint8Array(TILE_SIZE * TILE_SIZE);

    for (let y = 0; cell >= 0 && y < TILE_SIZE; y++) {
      pixels.set(
        sheet.pixels.subarray(
          (top + y) * sheet.width + left,
          (top + y) * sheet.width + left + TILE_SIZE,
        ),
        y * TILE_SIZE,
      );
    }

    const ruleRows = RULE_GLYPH_ROWS.get(tile);

    if (ruleRows) {
      // One byte per row, the leftmost pixel in the top bit.
      for (const [y, row] of ruleRows.entries()) {
        for (let x = 0; x < TILE_SIZE; x++) {
          pixels[y * TILE_SIZE + x] = (row >>> (TILE_SIZE - 1 - x)) & 1;
        }
      }
    }

    return { width: TILE_SIZE, height: TILE_SIZE, pixels, palette: sheet.palette };
  });
}

function spriteBytes(assets: ArtworkBitmaps, name: string): Uint8Array {
  const bytes = assets.sprites[name];

  if (bytes === undefined) {
    throw new Error('Artwork is missing an image');
  }

  return bytes;
}

/** Decode each authored picture independently. */
export function decodeGameArtwork(assets: ArtworkBitmaps): GameArtwork {
  if (spriteFiles.some((name) => assets.sprites[name] === undefined)) {
    throw new Error('Artwork is missing an image');
  }

  if (Object.keys(assets.sprites).some((name) => !spriteFiles.includes(name))) {
    throw new Error('Artwork has an image no pose names');
  }

  const glyphs = fontGlyphs(decodeIndexedBitmap(assets.font));
  const sprites = new Map(
    [...new Set(spriteFiles)].map((name) => {
      const bitmap = decodeIndexedBitmap(spriteBytes(assets, name));

      if (bitmap.palette.length !== SPRITE_PALETTE_COLORS) {
        throw new Error('Sprite palette differs');
      }

      return [name, bitmap] as const;
    }),
  );
  const splash = decodeIndexedBitmap(assets.splash);

  if (splash.width !== SPLASH_PICTURE.width || splash.height !== SPLASH_PICTURE.height) {
    throw new Error(
      `The publisher splash must be ${String(SPLASH_PICTURE.width)} × ${String(SPLASH_PICTURE.height)}`,
    );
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

/**
 * The sprite pictures a game draws: the shipped ones and the bitmaps each family brings, decoded the
 * same way. A picture that does not decode, has another palette or is named like another is an
 * error naming the file.
 */
export function spritesWithPictures(
  shipped: ReadonlyMap<string, IndexedBitmap>,
  families: readonly ActorFamily[],
): ReadonlyMap<string, IndexedBitmap> {
  const brought = families.flatMap(({ pictures = {} }) => Object.entries(pictures));

  if (brought.length === 0) {
    return shipped;
  }

  const sprites = new Map(shipped);

  for (const [name, bytes] of brought) {
    if (sprites.has(name)) {
      throw new Error(`The picture ${name} is brought twice`);
    }

    const bitmap = decodeIndexedBitmap(bytes);

    if (bitmap.palette.length !== SPRITE_PALETTE_COLORS) {
      throw new Error(`The picture ${name} has a different sprite palette`);
    }

    sprites.set(name, bitmap);
  }

  return sprites;
}

/** The bitmaps of a family's folder as the page embeds them (data URLs by image name). */
export function embeddedPictures(
  sources: Readonly<Record<string, string>>,
): Readonly<Record<string, Uint8Array>> {
  return Object.fromEntries(
    Object.entries(sources).map(([name, url]) => [name, decodeBitmapDataUrl(url)]),
  );
}

export function decodeEmbeddedArtwork(sources: EmbeddedArtwork): GameArtwork {
  return decodeGameArtwork({
    font: decodeBitmapDataUrl(sources.font),
    splash: decodeBitmapDataUrl(sources.splash),
    title: {
      cga: decodeBitmapDataUrl(sources.title.cga),
      ega: decodeBitmapDataUrl(sources.title.ega),
    },
    sprites: Object.fromEntries(
      Object.entries(sources.sprites).map(([name, url]) => [name, decodeBitmapDataUrl(url)]),
    ),
  });
}
