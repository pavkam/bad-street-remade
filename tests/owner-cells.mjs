// The renderer's owner records that something still reads: the tiles of the first four artwork
// cells and of cells 10 to 13 (the glyph 255 edge mask), with the owner and saved owner that feed
// them. Before the dead ones were removed the renderer held all 26 cells; both shapes work here.
export const EDGE_CELLS = [0, 1, 2, 3, 10, 11, 12, 13];
const FULL_CELL_COUNT = 26;

/** The record of a cell, or undefined for a cell nothing reads. */
export function ownerCell(game, cell) {
  const cells = game.renderer.ownerCells;

  if (cells.length === FULL_CELL_COUNT) {
    return cells[cell];
  }

  return cells[EDGE_CELLS.indexOf(cell)];
}

/** [owner, savedOwner, tile] of every surviving cell. */
export function edgeOwnerState(game) {
  return EDGE_CELLS.map((cell) => {
    const { owner, savedOwner, tile } = ownerCell(game, cell);

    return [owner, savedOwner, tile];
  });
}

export const FULL_CELLS = FULL_CELL_COUNT;
