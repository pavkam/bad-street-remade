import { GlyphTile } from '../ui/font.js';
import type { ScreenLine, ScreenTextContext } from '../ui/screen-text.js';
import { TileGrid } from './video-format.js';
import { BYTE_MASK, requiredAt, WORD_MASK } from '../encoding.js';

import type { SceneRenderer } from './scene/renderer.js';
import { placesOf, type Score } from '../session/score-value.js';

/** What drawing tiles needs of the game: the two tile layers. */
export interface TileContext {
  readonly renderer: Pick<SceneRenderer, 'primaryTiles' | 'overlayTiles' | 'hudShown' | 'backdrop'>;
  /** Marks a rectangle of tiles for redraw at the next scene frame. */
  readonly invalidateTiles: InvalidateTiles;
}

export interface TileRectangle {
  left: number;
  right: number;
  top: number;
  bottom: number;
}
export type InvalidateTiles = (rectangle: TileRectangle) => void;

function invalidateTileRectangle(index: number, invalidate: InvalidateTiles): void {
  // The cell is on the tile plane (fewer than 1,024 cells, 40 to a row), so the rectangle lies within
  // the 160 byte columns and 208 rows of the picture and needs no wrap at 256.
  const top = Math.floor(index / TileGrid.Columns) * TileGrid.TileHeight;
  const left = (index % TileGrid.Columns) * TileGrid.SceneTileWidth;

  invalidate({
    left,
    right: left + TileGrid.SceneTileWidth,
    top,
    bottom: top + TileGrid.TileHeight,
  });
}

export function writePrimaryTile(state: TileContext, index: number, tile: number): boolean {
  const destination = index & WORD_MASK;

  if (requiredAt(state.renderer.primaryTiles, destination) === (tile & BYTE_MASK)) {
    return false;
  }

  state.renderer.primaryTiles[destination] = tile & BYTE_MASK;
  invalidateTileRectangle(index, state.invalidateTiles);

  return true;
}

export function writeOverlayTile(state: TileContext, index: number, color: number): boolean {
  const destination = index & WORD_MASK;

  if (requiredAt(state.renderer.overlayTiles, destination) === (color & BYTE_MASK)) {
    return false;
  }

  state.renderer.overlayTiles[destination] = color & BYTE_MASK;
  invalidateTileRectangle(index, state.invalidateTiles);

  return true;
}

export function drawScreenText(
  state: TileContext & ScreenTextContext,
  lines: readonly ScreenLine[],
  origin = 0,
  color?: number,
): void {
  for (const line of lines) {
    const start = origin + line.row * TileGrid.Columns + line.column;
    let cursor = start;

    for (const glyph of line.glyphs) {
      writePrimaryTile(state, cursor, typeof glyph === 'number' ? glyph : glyph(state));
      cursor++;
    }

    if (color !== undefined) {
      state.renderer.overlayTiles.fill(color, start, cursor);
    }
  }
}

/** The tiles of a score: its digits, the leading zeros blank and the last place always shown. */
export function scoreTiles(score: Score): number[] {
  let significant = false;

  const places = placesOf(score);

  return places.map((digit, cursor) => {
    significant ||= digit !== 0;

    return significant || cursor === places.length - 1
      ? GlyphTile.digitZero + digit
      : GlyphTile.blank;
  });
}

export function drawScore(state: TileContext, destination: number, score: Score): void {
  for (const [cursor, tile] of scoreTiles(score).entries()) {
    writePrimaryTile(state, destination + cursor, tile);
  }
}
