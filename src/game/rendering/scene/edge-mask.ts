import { Screen } from '../screen.js';
import { TileGrid } from '../video-format.js';

/** A tile plane holds the 1000 cells of the screen and 24 more; the last eight are the edge mask's rows. */
export const TILE_PLANE_CELLS = 1024;

/**
 * The edge mask: a tile glyph whose eight rows are live. The tile row below the status panel (the
 * fourth, cells 120 to 159) shows glyph 255, whose eight bytes are not artwork but the eight tile-plane
 * cells 1016 to 1023, and those hold the tile numbers the first artwork cells of the sprite pool show
 * (cells 0 to 3 and 10 to 13). Where sprites stand, the street shows through that row as the mask says.
 */
export const EDGE_MASK = {
  /** The glyph number whose rows are the live mask. */
  glyph: 255,
  /** The first of the eight tile-plane cells holding its rows, past the street's tiles. */
  firstCell: TILE_PLANE_CELLS - TileGrid.TileHeight,
  /** The first cell of the tile row that shows it, and the overlay colour of that row. */
  rowFirstCell: 3 * Screen.tileColumns,
  rowColor: 6,
} as const;

/** A grid of sprite-pool artwork cells: the original numbers its cells along rows. */
interface CellGrid {
  readonly first: number;
  readonly columns: number;
  readonly rows: number;
}

/** The prop's one cell, the player's 3 × 3 cells and the shared pool's 4 × 4 (see artwork-rules.ts). */
const CELL_GRIDS: readonly CellGrid[] = [
  { first: 0, columns: 1, rows: 1 },
  { first: 1, columns: 3, rows: 3 },
  { first: 10, columns: 4, rows: 4 },
];

/**
 * The tile an artwork cell of the pool shows in the edge mask. Artwork cells run along the rows of
 * their grid, but the tiles run down its columns.
 */
export function artworkCellTile(cell: number): number {
  const grid = CELL_GRIDS.find(
    ({ first, columns, rows }) => cell >= first && cell < first + columns * rows,
  );

  if (grid === undefined) {
    throw new RangeError(`Artwork cell ${String(cell)} is in no grid`);
  }

  const offset = cell - grid.first;
  const row = Math.floor(offset / grid.columns);
  const column = offset % grid.columns;

  return grid.first + column * grid.rows + row;
}
