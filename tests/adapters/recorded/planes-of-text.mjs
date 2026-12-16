// The recordings held a screen's text as cells of the tile plane; the game keeps it as a record
// of lines on the backdrop. The plane the recordings saw is the plane with the lines written in.
import './tile-planes.mjs';
import { TileGrid } from '../../../dist/game/rendering/video-format.js';

/** The renderer's primary plane with the text of its backdrop written into the cells. */
export function planeWithText(renderer) {
  const plane = Array.from(renderer.primaryTiles);

  for (const { place, tiles } of renderer.backdrop.texts) {
    for (const [index, tile] of tiles.entries()) {
      plane[place.row * TileGrid.Columns + place.column + index] = tile;
    }
  }

  return plane;
}
