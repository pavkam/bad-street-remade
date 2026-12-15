import assert from 'node:assert/strict';
import test from 'node:test';
import { artworkCellTile, EDGE_MASK } from '../dist/game/rendering/scene/edge-mask.js';

// The tile each artwork cell of the sprite pool shows in the edge mask, as the original's table gave it
// (the tiles run down the columns of each grid, the cells along its rows).
const ORIGINAL_TABLE = [
  0, 1, 4, 7, 2, 5, 8, 3, 6, 9, 10, 14, 18, 22, 11, 15, 19, 23, 12, 16, 20, 24, 13, 17, 21, 25,
];

test('artwork cells map to the original tiles', () => {
  assert.deepEqual(
    ORIGINAL_TABLE.map((_, cell) => artworkCellTile(cell)),
    ORIGINAL_TABLE,
  );
  assert.throws(() => artworkCellTile(26), RangeError);
});

test('the edge mask keeps its recorded cells', () => {
  assert.deepEqual(
    { ...EDGE_MASK },
    { glyph: 255, firstCell: 1016, rowFirstCell: 120, rowColor: 6 },
  );
});
