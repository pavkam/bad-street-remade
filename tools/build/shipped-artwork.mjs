import { readdir, readFile } from 'node:fs/promises';
import { join, sep } from 'node:path';
import { pathToFileURL } from 'node:url';
import { checkGameColours, gamePalette } from './game-palette.mjs';
import { decodeIndexedPng, PictureError } from './indexed-png.mjs';
import { readStreetPictures } from './panorama-artwork.mjs';
import { PicturePacker, picturesModule } from './picture-pack.mjs';

const TITLE_FILE = 'assets/graphics/title.png';
const FONT_FILE = 'assets/graphics/font.png';
const SPLASH_FILE = 'assets/graphics/splash.png';
const SPRITE_FOLDER = 'assets/graphics/sprites';
const HUD_FOLDER = 'assets/graphics/hud';

/**
 * The names of every picture below a folder, as the poses name them (`player/walk-wide`, the
 * file `player/walk-wide.png`).
 */
async function bitmapNames(directory) {
  return (await readdir(directory, { recursive: true }))
    .filter((file) => file.endsWith('.png'))
    .map((file) => file.slice(0, -'.png'.length).split(sep).join('/'))
    .sort();
}

/** Glyph cells per row of `font.png`. */
export const FONT_SHEET_COLUMNS = 16;

/**
 * The tile codes that `font.png` draws, in sheet order: every code the font defines but blank and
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
    sheet.pixels.some((pixel) => pixel > 1)
  ) {
    throw new PictureError(
      FONT_FILE,
      `The font sheet must be ${String(FONT_SHEET_COLUMNS * tileSize)} x ${String(rows * tileSize)} of one bit shapes (index 0 and 1)`,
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

    return {
      width: tileSize,
      height: tileSize,
      pixels,
    };
  });
}

/** The title picture: its size is the picture's, its pixels are the game's palette indices. */
function titlePicture(picture, file, size) {
  if (picture.width !== size.width || picture.height !== size.height) {
    throw new PictureError(
      file,
      `The title picture must be ${String(size.width)} x ${String(size.height)}`,
    );
  }

  return picture;
}

/**
 * Every picture the game ships, decoded and checked: the sprites (exactly the files the poses
 * name), the status panel's bar pieces (exactly the files it names), the font cut into tiles, the street panoramas and their patches, the publisher splash and the title picture. The pixels are
 * one blob `data`; the rest says where each picture is in it.
 */
export async function shippedArtwork(root, spriteFiles) {
  const load = (path) => import(pathToFileURL(join(root, 'dist', path)).href);
  const [font, { PICTURE_SIZE }, { hudPictureNames }] = await Promise.all([
    load('game/ui/font.js'),
    load('game/rendering/drawing.js'),
    load('game/rendering/status-panel.js'),
  ]);
  const monochromeWidth = PICTURE_SIZE.width * 2;
  const read = async (file) => new Uint8Array(await readFile(join(root, file)));
  const named = [...new Set(spriteFiles)].sort();
  const actual = await bitmapNames(join(root, SPRITE_FOLDER));

  for (const name of actual.filter((file) => !named.includes(file))) {
    throw new PictureError(`${SPRITE_FOLDER}/${name}.png`, 'No pose names this picture');
  }

  for (const name of named.filter((file) => !actual.includes(file))) {
    throw new PictureError(
      `${SPRITE_FOLDER}/${name}.png`,
      'A pose names this picture but the file is missing',
    );
  }

  const hudFiles = await bitmapNames(join(root, HUD_FOLDER));

  for (const name of hudFiles.filter((file) => !hudPictureNames.includes(file))) {
    throw new PictureError(`${HUD_FOLDER}/${name}.png`, 'The status panel names no such picture');
  }

  for (const name of hudPictureNames.filter((file) => !hudFiles.includes(file))) {
    throw new PictureError(
      `${HUD_FOLDER}/${name}.png`,
      'The status panel names this picture but the file is missing',
    );
  }

  const palette = await gamePalette(root);
  const packer = new PicturePacker();
  const glyphs = fontGlyphs(
    decodeIndexedPng(await read(FONT_FILE), FONT_FILE),
    font,
    font.GLYPH_SIZE,
    // A glyph's number 0 is the cell around the character: a hole, which the text's ink fills.
  ).map((glyph) => packer.add({ ...glyph, colours: palette, transparent: 0 }));
  const sprites = {};

  for (const name of named) {
    const file = `${SPRITE_FOLDER}/${name}.png`;
    const sprite = decodeIndexedPng(await read(file), file);

    checkGameColours(sprite, file, palette);
    sprites[name] = packer.add({ ...sprite, colours: palette });
  }

  const hud = {};

  for (const name of hudPictureNames) {
    const file = `${HUD_FOLDER}/${name}.png`;
    const picture = decodeIndexedPng(await read(file), file);

    checkGameColours(picture, file, palette);
    hud[name] = packer.add({ ...picture, colours: palette });
  }

  const splash = decodeIndexedPng(await read(SPLASH_FILE), SPLASH_FILE);

  if (splash.width !== monochromeWidth || splash.height !== PICTURE_SIZE.height) {
    throw new PictureError(
      SPLASH_FILE,
      `The publisher splash must be ${String(monochromeWidth)} x ${String(PICTURE_SIZE.height)}`,
    );
  }

  if (splash.pixels.some((color) => color > 1)) {
    throw new PictureError(SPLASH_FILE, 'Splash artwork must be monochrome');
  }

  const title = packer.add({
    ...titlePicture(decodeIndexedPng(await read(TITLE_FILE), TITLE_FILE), TITLE_FILE, {
      width: PICTURE_SIZE.width,
      height: PICTURE_SIZE.height,
    }),
    colours: palette,
  });

  const panoramas = Object.fromEntries(
    readStreetPictures().map(({ name, width, height, opening, patches }) => [
      name,
      {
        opening: packer.add({ width, height, pixels: opening, colours: palette }),
        patches: Object.fromEntries(
          Object.entries(patches).map(([entry, { x, y, width: w, height: h, pixels }]) => [
            entry,
            { x, y, ...packer.add({ width: w, height: h, pixels, colours: palette }) },
          ]),
        ),
      },
    ]),
  );
  const splashEntry = packer.add({ ...splash, colours: palette });
  const { data } = packer.finish();

  return { data, glyphs, sprites, hud, panoramas, splash: splashEntry, title };
}

/** The esbuild plugin that serves `badstr:artwork`: the shipped pictures, decoded when the game is built. */
export function shippedArtworkPlugin(root, spriteFiles) {
  return picturesModule('badstr:artwork', async () => {
    const { data, ...fields } = await shippedArtwork(root, spriteFiles);

    return { data, fields };
  });
}
