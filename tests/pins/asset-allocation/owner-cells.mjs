// The renderer's owner records, which are the ones something reads: the tiles of artwork cells 0
// to 3 and 10 to 13 (the glyph 255 edge mask) with the owner and saved owner that feed them.
// The fixtures were recorded when the renderer still held all 26 cells; the 18 others were read by
// nothing, so only these appear in them.
const EDGE_CELLS = [0, 1, 2, 3, 10, 11, 12, 13];

export const FULL_CELLS = 26;

/** The record of an artwork cell, or undefined for a cell nothing reads. */
export function ownerCell(game, cell) {
  return game.renderer.ownerCells[EDGE_CELLS.indexOf(cell)];
}

/** [owner, savedOwner, tile] of every record. */
export function edgeOwnerState(game) {
  // The original's byte for "no owner" is 255; the game holds undefined.
  const recorded = (owner) => owner ?? 255;

  return game.renderer.ownerCells.map(({ owner, savedOwner, tile }) => [
    recorded(owner),
    recorded(savedOwner),
    tile,
  ]);
}
