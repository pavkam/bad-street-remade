// The recordings held a screen's text as cells of the tile plane; the game keeps it as a record
// of lines on the backdrop. The plane the recordings saw is the plane with the lines written in.
import './tile-planes.mjs';
import { fontTiles } from '../../../dist/game/ui/font.js';
import { TileGrid } from '../../../dist/game/rendering/video-format.js';

/** The renderer's primary plane with the text of its backdrop written into the cells. */
export function planeWithText(renderer) {
  const plane = Array.from(renderer.primaryTiles);

  for (const { column, row, text } of renderer.backdrop.texts) {
    for (const [index, tile] of fontTiles(text).entries()) {
      plane[row * TileGrid.Columns + column + index] = tile;
    }
  }

  return plane;
}
