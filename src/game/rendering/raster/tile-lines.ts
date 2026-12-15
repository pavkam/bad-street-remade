import { LOW_NIBBLE_MASK, requiredAt, toByte } from '../../encoding.js';
import { copyPixels } from '../pixels.js';
import { lineOffset, type VideoBuffers } from '../video-buffers.js';
import { SPECIAL_TILE_COLOR_BIT, TileGrid } from '../video-format.js';

import type { GameComponents } from '../../components.js';

const TILE_WIDTH = TileGrid.PixelTileWidth;
const PALETTE_ENTRIES = TileGrid.PaletteEntries;
const FOREGROUND_ENTRY = 3;
/** A four-colour tile byte holds four two-bit pixels, high pair first. */
const BITS_PER_FOUR_COLOR_PIXEL = 2;
const FOUR_COLOR_PIXEL_MASK = 3;
const FIRST_FOUR_COLOR_SHIFT = 6;
/** A two-colour tile byte holds one bit per pixel, the leftmost in the high bit. */
const FIRST_PIXEL_BIT = 0x80;
/** A tile line number within its tile. */
const TILE_LINE_MASK = TileGrid.TileHeight - 1;

/** The picture value of a tile colour at a pixel of a screen line; each profile has its own rule. */
export type TilePixel = (color: number, line: number, pixel: number) => number;

/**
 * The colour of one pixel of a tile line. A glyph row picks the colour: with four colours each
 * pixel pair takes the palette entry its two-bit field names; with two, a set bit (leftmost
 * first) takes the foreground and the rest the background.
 */
function tileColor(
  palettes: readonly number[],
  palette: number,
  mask: number,
  fourColors: boolean,
  pixel: number,
): number {
  if (mask !== 0) {
    if (fourColors) {
      // A four-colour tile packs four two-bit pixels in a byte, each shown across two screen pixels.
      const shift = FIRST_FOUR_COLOR_SHIFT - (pixel >> 1) * BITS_PER_FOUR_COLOR_PIXEL;

      return requiredAt(palettes, palette + ((mask >>> shift) & FOUR_COLOR_PIXEL_MASK));
    }

    if (mask & (FIRST_PIXEL_BIT >>> pixel)) {
      return requiredAt(palettes, palette + FOREGROUND_ENTRY);
    }
  }

  return requiredAt(palettes, palette);
}

/**
 * Expand the tile rectangle in the renderer's clip box, line by line, into the work rows and
 * remember it in the background cache; or restore it from the cache of the last tile draw. Both
 * profiles share this walk: only the picture value of a tile colour (`tilePixel`) differs.
 */
export function renderTileRectangleLines(
  game: GameComponents,
  buffers: VideoBuffers,
  tilePixel: TilePixel,
): void {
  const { renderer } = game;
  const width = renderer.cursor.rectangleWidth;
  const fromCache = renderer.backgroundSource === 'cache';
  // The rectangle starts on an even pair of columns.
  const left = Math.floor(renderer.clipLeft / TileGrid.SceneTileWidth) * TILE_WIDTH;

  for (;;) {
    const line = renderer.clipTop;
    const destination = lineOffset(line) + left;

    if (fromCache) {
      renderer.restoreBackgroundLine(buffers, line, left, width * TILE_WIDTH);
    } else {
      for (let cell = 0; cell < width; cell++) {
        const column = toByte(renderer.cursor.firstTileColumn + cell);
        const glyph = requiredAt(renderer.primaryTiles, renderer.cursor.tileRow + column);
        const mask = glyph === 0 ? 0 : renderer.readGlyphRow(glyph, renderer.cursor.tileLine);
        const fourColors = requiredAt(renderer.tileColorModes, column) !== 0;
        const palette = renderer.cursor.paletteRow + cell * PALETTE_ENTRIES;
        const target = destination + cell * TILE_WIDTH;

        for (let pixel = 0; pixel < TILE_WIDTH; pixel++) {
          buffers.work[target + pixel] = tilePixel(
            tileColor(renderer.palettes, palette, mask, fourColors, pixel),
            line,
            pixel,
          );
        }
      }

      copyPixels(buffers.work, buffers.underlay, destination, destination, width * TILE_WIDTH);
    }

    const nextLine = line + 1;

    if (nextLine >= renderer.clipBottom) {
      return;
    }

    renderer.clipTop = nextLine;
    renderer.cursor.tileLine = nextLine & TILE_LINE_MASK;

    if (nextLine & TILE_LINE_MASK) {
      continue;
    }

    renderer.cursor.tileRow += TileGrid.Columns;

    if (!fromCache) {
      refreshForegroundsOfNextTileRow(game, width);
    }
  }
}

/**
 * Entering the next tile row, a cell whose overlay colour differs from the row above gets a new
 * foreground: colours with the special bit draw in four colours and keep the rest of the nibble
 * out of the foreground.
 */
function refreshForegroundsOfNextTileRow(game: GameComponents, width: number): void {
  const { renderer } = game;
  const colors = renderer.cursor.colorRow;

  renderer.cursor.colorRow = colors + TileGrid.Columns;

  for (let cell = 0; cell < width; cell++) {
    const column = renderer.cursor.firstTileColumn + cell;
    const source = colors + column;
    const color = requiredAt(renderer.overlayTiles, source + TileGrid.Columns);

    if (color !== requiredAt(renderer.overlayTiles, source)) {
      const special = SPECIAL_TILE_COLOR_BIT & color;

      renderer.tileColorModes[column] = special;
      renderer.palettes[renderer.cursor.paletteRow + cell * PALETTE_ENTRIES + FOREGROUND_ENTRY] =
        color & (special ^ LOW_NIBBLE_MASK);
    }
  }
}
