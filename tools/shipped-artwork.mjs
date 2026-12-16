import { readdir, readFile } from 'node:fs/promises';
import { join, sep } from 'node:path';
import { pathToFileURL } from 'node:url';
import { decodeIndexedBitmap, decodeSpritePicture, PictureError } from './bitmap.mjs';
import { PicturePacker, picturesModule } from './picture-pack.mjs';

/** The four CGA colours the title picture's palette may use, as indices into the 16-colour table. */
const CGA_TITLE_COLORS = [0, 3, 5, 7];
const FONT_FILE = 'assets/graphics/font.bmp';
const SPLASH_FILE = 'assets/graphics/splash.bmp';
const SPRITE_FOLDER = 'assets/graphics/sprites';

/** The names of every bitmap below a folder, as the poses name them (`player/walk-wide.bmp`). */
async function bitmapNames(directory) {
  return (await readdir(directory, { recursive: true }))
    .filter((file) => file.endsWith('.bmp'))
    .map((file) => file.split(sep).join('/'))
    .sort();
}

/** Glyph cells per row of `font.bmp`. */
export const FONT_SHEET_COLUMNS = 16;

/**
 * The tile codes that `font.bmp` draws, in sheet order: every code the font defines but blank and
 * the ones drawn by rule (`RULE_GLYPH_ROWS`). The sheet's cell n holds the glyph of tile n of this
 * list; a tile code only meets the sheet through it.
 */
export function fontSheetTiles(font) {
  return Array.from({ length: font.FONT_GLYPH_COUNT }, (_, tile) => tile).filter(
    (tile) => tile !== font.GlyphTile.blank && !font.RULE_GLYPH_ROWS.has(tile),
  );
}

/**
 * The font sheet cut into one 8 x 8 picture per tile code (see `fontSheetTiles`); the rule-drawn
 * tiles come from their rows.
 */
function fontGlyphs(sheet, font, tileSize) {
  const sheetTiles = fontSheetTiles(font);
  const rows = Math.ceil(sheetTiles.length / FONT_SHEET_COLUMNS);

  if (
    sheet.width !== FONT_SHEET_COLUMNS * tileSize ||
    sheet.height !== rows * tileSize ||
    sheet.palette.length !== 2
  ) {
    throw new PictureError(
      FONT_FILE,
      `The font sheet must be ${String(FONT_SHEET_COLUMNS * tileSize)} x ${String(rows * tileSize)} with two palette colours`,
    );
  }

  return Array.from({ length: font.FONT_GLYPH_COUNT }, (_, tile) => {
    const cell = sheetTiles.indexOf(tile);
    const left = (cell % FONT_SHEET_COLUMNS) * tileSize;
    const top = Math.floor(cell / FONT_SHEET_COLUMNS) * tileSize;
    const pixels = new Uint8Array(tileSize * tileSize);

    for (let y = 0; cell >= 0 && y < tileSize; y++) {
      pixels.set(
        sheet.pixels.subarray(
          (top + y) * sheet.width + left,
          (top + y) * sheet.width + left + tileSize,
        ),
        y * tileSize,
      );
    }

    const ruleRows = font.RULE_GLYPH_ROWS.get(tile);

    if (ruleRows) {
      // One byte per row, the leftmost pixel in the top bit.
      for (const [y, row] of ruleRows.entries()) {
        for (let x = 0; x < tileSize; x++) {
          pixels[y * tileSize + x] = (row >>> (tileSize - 1 - x)) & 1;
        }
      }
    }

    return { width: tileSize, height: tileSize, pixels, palette: sheet.palette };
  });
}

/** A title picture, its pixels renumbered to the profile's palette indices. */
function titlePicture(bytes, profile, file, size, colours) {
  const picture = decodeIndexedBitmap(bytes, file);

  if (picture.width !== size.width || picture.height !== size.height) {
    throw new PictureError(
      file,
      `The title picture must be ${String(size.width)} x ${String(size.height)}`,
    );
  }

  // The palettes are looked up by colour index, which the picture's pixels are.
  const palette =
    profile === 'cga' ? CGA_TITLE_COLORS.map((index) => colours.cga[index]) : [...colours.ega];
  const inks = picture.palette.map((rgb, index) => {
    if (palette[index] === rgb) {
      return index;
    }

    const ink = palette.findIndex((color) => color === rgb);

    if (ink < 0) {
      throw new PictureError(
        file,
        `The title picture contains a color outside the ${profile} palette`,
      );
    }

    return ink;
  });

  return { ...picture, palette, pixels: picture.pixels.map((pixel) => inks[pixel]) };
}

/**
 * Every picture the game ships, decoded and checked: the sprites (exactly the files the poses
 * name), the font cut into tiles, the publisher splash and the two title pictures. The pixels are
 * one blob `data`; the rest says where each picture is in it.
 */
export async function shippedArtwork(root, spriteFiles) {
  const load = (path) => import(pathToFileURL(join(root, 'dist', path)).href);
  const [font, { Screen }, video] = await Promise.all([
    load('game/ui/font.js'),
    load('game/rendering/screen.js'),
    load('game/rendering/video-format.js'),
  ]);
  const read = async (file) => new Uint8Array(await readFile(join(root, file)));
  const named = [...new Set(spriteFiles)].sort();
  const actual = await bitmapNames(join(root, SPRITE_FOLDER));

  for (const name of actual.filter((file) => !named.includes(file))) {
    throw new PictureError(`${SPRITE_FOLDER}/${name}`, 'No pose names this picture');
  }

  for (const name of named.filter((file) => !actual.includes(file))) {
    throw new PictureError(
      `${SPRITE_FOLDER}/${name}`,
      'A pose names this picture but the file is missing',
    );
  }

  const packer = new PicturePacker();
  const glyphs = fontGlyphs(
    decodeIndexedBitmap(await read(FONT_FILE), FONT_FILE),
    font,
    Screen.tileSize,
  ).map((glyph) => packer.add(glyph));
  const sprites = {};

  for (const name of named) {
    const file = `${SPRITE_FOLDER}/${name}`;

    sprites[name] = packer.add(decodeSpritePicture(await read(file), file));
  }

  const splash = decodeIndexedBitmap(await read(SPLASH_FILE), SPLASH_FILE);

  if (splash.width !== video.Picture.MonochromeWidth || splash.height !== video.Picture.Height) {
    throw new PictureError(
      SPLASH_FILE,
      `The publisher splash must be ${String(video.Picture.MonochromeWidth)} x ${String(video.Picture.Height)}`,
    );
  }

  if (splash.pixels.some((color) => color > 1)) {
    throw new PictureError(SPLASH_FILE, 'Splash artwork must be monochrome');
  }

  const title = {};

  for (const profile of ['cga', 'ega']) {
    const file = `assets/graphics/title-${profile}.bmp`;

    title[profile] = packer.add(
      titlePicture(
        await read(file),
        profile,
        file,
        { width: video.Picture.Width, height: video.Picture.Height },
        { cga: video.CGA_RGB, ega: video.EGA_RGB },
      ),
    );
  }

  const splashPixels = packer.addPixels(splash.pixels);
  const { data, palettes } = packer.finish();

  return { data, palettes, glyphs, sprites, splash: splashPixels, title };
}

/** The esbuild plugin that serves `badstr:artwork`: the shipped pictures, decoded when the game is built. */
export function shippedArtworkPlugin(root, spriteFiles) {
  return picturesModule('badstr:artwork', async () => {
    const { data, ...fields } = await shippedArtwork(root, spriteFiles);

    return { data, fields };
  });
}
