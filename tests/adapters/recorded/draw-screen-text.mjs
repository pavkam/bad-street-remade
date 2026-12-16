// The recordings drew a screen's text into the tile planes, cell by cell, asking for a repaint of each
// cell that changed (the writer the game had before its screens were lines of text on a backdrop and
// its status panel was painted from values). This is that writer, for the recording of screen text.
import './tile-planes.mjs';
import { TileGrid } from '../../../dist/game/rendering/video-format.js';

const BYTE_MASK = 0xff;
const WORD_MASK = 0xffff;

function invalidateTileRectangle(index, invalidate) {
  const top = Math.floor(index / TileGrid.Columns) * TileGrid.TileHeight;
  const left = (index % TileGrid.Columns) * TileGrid.SceneTileWidth;

  invalidate({
    left,
    right: left + TileGrid.SceneTileWidth,
    top,
    bottom: top + TileGrid.TileHeight,
  });
}

function writePrimaryTile(state, index, tile, invalidate) {
  const destination = index & WORD_MASK;

  if (state.renderer.primaryTiles[destination] === (tile & BYTE_MASK)) {
    return false;
  }

  state.renderer.primaryTiles[destination] = tile & BYTE_MASK;
  invalidateTileRectangle(index, invalidate);

  return true;
}

/** Draw lines of text into the primary plane, and their colour into the overlay plane when given; each cell that changed is reported to `invalidate`. */
export function drawScreenText(state, lines, origin = 0, color, invalidate = () => undefined) {
  for (const line of lines) {
    const start = origin + line.row * TileGrid.Columns + line.column;
    let cursor = start;

    for (const glyph of line.glyphs) {
      writePrimaryTile(state, cursor, typeof glyph === 'number' ? glyph : glyph(state), invalidate);
      cursor++;
    }

    if (color !== undefined) {
      state.renderer.overlayTiles.fill(color, start, cursor);
    }
  }
}
