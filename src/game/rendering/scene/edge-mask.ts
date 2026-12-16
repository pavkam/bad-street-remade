import type { Spot } from '../../entities/street-room.js';

/** A tile plane holds the 1000 cells of the screen and 24 more the recorded planes had. */
export const TILE_PLANE_CELLS = 1024;

/**
 * Rule edge-mask-row-is-plain. The original drew the tile row below the status panel (the fourth)
 * with a glyph whose eight rows were live bytes holding the tile numbers of the first sprite-pool
 * artwork cells, in blue ink on the scene's own blue background: whatever the mask held, the row
 * showed that blue (the picture is the same with the mask zeroed on every recorded tape). The game
 * keeps only what the mask was fed from, who fills each spot of the street, since that places the
 * street prop (`EdgeMaskTiles`).
 */

/** A grid of sprite-pool artwork cells: the original numbers its cells along rows. */
interface CellGrid {
  readonly first: number;
  readonly columns: number;
  readonly rows: number;
}

/** The prop's one cell, the player's 3 × 3 cells and the shared pool's 4 × 4 . */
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

/**
 * The eight cells of the sprite pool the mask shows, in the order of the tile plane's mask rows, and the
 * spot of the street each belongs to: the prop's cell, the player's three and the top row above each
 * of the two places (two cells each).
 */
const MASK_CELLS: readonly { readonly cell: number; readonly spot: Spot }[] = [
  { cell: 0, spot: 'prop' },
  { cell: 1, spot: 'player' },
  { cell: 2, spot: 'player' },
  { cell: 3, spot: 'player' },
  { cell: 10, spot: { top: 0 } },
  { cell: 11, spot: { top: 0 } },
  { cell: 12, spot: { top: 1 } },
  { cell: 13, spot: { top: 1 } },
];

/** What the room says of a spot: the slot of the actor that fills it, if any. */
export type SpotHolder = (spot: Spot) => number | undefined;

/**
 * The tiles the mask rows show. A spot of the street shows its cells' tiles once an actor has filled it
 * at a prepared picture, and keeps them from then on; until then its rows hold tile 0. Also kept: who
 * held the prop at the last prepared picture, which places the prop's anchor.
 */
export class EdgeMaskTiles {
  /** The tile of each mask row. */
  readonly tiles: number[] = MASK_CELLS.map(() => 0);
  /** The slot that held the prop at the last prepared picture; the game starts with the player's slot there. */
  propHolder: number | undefined = 0;

  /** Notes who fills each spot now (a picture whose actors moved is being prepared). */
  prepare(holderOf: SpotHolder): void {
    MASK_CELLS.forEach(({ cell, spot }, row) => {
      const holder = holderOf(spot);

      if (spot === 'prop') {
        this.propHolder = holder;
      }

      if (holder !== undefined) {
        this.tiles[row] = artworkCellTile(cell);
      }
    });
  }

  /** Forgets who held the prop: a new stage starts without actors (the tiles stay). */
  forgetHolders(): void {
    this.propHolder = undefined;
  }
}
