import assert from 'node:assert/strict';
import test from 'node:test';
import { newRoom, occupy } from './adapters/room-probe.mjs';
import {
  recordedCells,
  recordedRegionsOverlap,
  recordedVariantTable,
  requestOf,
  variantAt,
  variantNumber,
} from './adapters/recorded/recorded-variants.mjs';

// Pins the ten artwork variants' sizes, lanes, tile cells and conflicts, recorded from the layout
// as the original stores it (first cell, rows, columns, stride) before it was restated as regions.
const VARIANTS = [
  { width: 24, heightLane: 3, spawnLane: 3, linkedAnchorWidth: 48 },
  { width: 24, heightLane: 3, spawnLane: 3, linkedAnchorWidth: 48 },
  { width: 48, heightLane: 1, spawnLane: 1, linkedAnchorWidth: 96 },
  { width: 48, heightLane: 3, spawnLane: 3, linkedAnchorWidth: 96 },
  { width: 24, heightLane: 3, spawnLane: 3, linkedAnchorWidth: 48 },
  { width: 24, heightLane: 3, spawnLane: 3, linkedAnchorWidth: 48 },
  { width: 36, heightLane: 3, spawnLane: 3, linkedAnchorWidth: 72 },
  { width: 48, heightLane: 3, spawnLane: 3, linkedAnchorWidth: 96 },
  { width: 36, heightLane: 255, spawnLane: 255, linkedAnchorWidth: 72 },
  { width: 12, heightLane: 255, spawnLane: 255, linkedAnchorWidth: 24 },
];
const CELLS = {
  0: '10:0 11:24 14:0 15:24 18:0 19:24 22:0 23:24',
  1: '12:0 13:24 16:0 17:24 20:0 21:24 24:0 25:24',
  2: '10:0 11:24 12:48 13:72 14:0 15:24 16:48 17:72',
  3: '18:0 19:24 20:48 21:72 22:0 23:24 24:48 25:72',
  4: '18:0 19:24 22:0 23:24',
  5: '20:0 21:24 24:0 25:24',
  6: '10:0 11:24 12:48 14:0 15:24 16:48 18:0 19:24 20:48 22:0 23:24 24:48',
  7: '10:0 11:24 12:48 13:72 14:0 15:24 16:48 17:72 18:0 19:24 20:48 21:72 22:0 23:24 24:48 25:72',
  8: '1:0 2:24 3:48 4:0 5:24 6:48 7:0 8:24 9:48',
  9: '0:0',
};
const CONFLICTS = [
  [0, 0],
  [0, 2],
  [0, 3],
  [0, 4],
  [0, 6],
  [0, 7],
  [1, 1],
  [1, 2],
  [1, 3],
  [1, 5],
  [1, 6],
  [1, 7],
  [2, 0],
  [2, 1],
  [2, 2],
  [2, 6],
  [2, 7],
  [3, 0],
  [3, 1],
  [3, 3],
  [3, 4],
  [3, 5],
  [3, 6],
  [3, 7],
  [4, 0],
  [4, 3],
  [4, 4],
  [4, 6],
  [4, 7],
  [5, 1],
  [5, 3],
  [5, 5],
  [5, 6],
  [5, 7],
  [6, 0],
  [6, 1],
  [6, 2],
  [6, 3],
  [6, 4],
  [6, 5],
  [6, 6],
  [6, 7],
  [7, 0],
  [7, 1],
  [7, 2],
  [7, 3],
  [7, 4],
  [7, 5],
  [7, 6],
  [7, 7],
];

const NUMBERS = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9];

test('each recorded variant keeps its sprite size, lanes and linked-anchor width in its size', () => {
  assert.deepEqual(
    recordedVariantTable().map(({ width, heightLane, spawnLane, linkedAnchorWidth }) => ({
      width,
      heightLane,
      spawnLane,
      linkedAnchorWidth,
    })),
    VARIANTS,
  );
});

test('each recorded variant owns the same tile cells with the same column offsets', () => {
  for (const [variant, expected] of Object.entries(CELLS)) {
    assert.equal(
      recordedCells(Number(variant))
        .map(({ cell, columnOffset }) => `${cell}:${columnOffset}`)
        .join(' '),
      expected,
      `variant ${variant}`,
    );
  }
});

test('the shared variants conflict exactly where their tile cells overlap', () => {
  const actual = [];

  for (let first = 0; first < 8; first++) {
    for (let second = 0; second < 8; second++) {
      if (recordedRegionsOverlap(first, second)) {
        actual.push([first, second]);
      }
    }
  }

  assert.deepEqual(actual, CONFLICTS);
});

// The original's per-variant "frame bottom" table, which the mirrored drawing reads. Its ten values
// are the variants' pixel widths, so the drawing reads the width (src/game/rendering/scene/frame.ts).
const ORIGINAL_FRAME_BOTTOMS = [24, 24, 48, 48, 24, 24, 36, 48, 36, 12];

test("the street's room gives what the recorded rectangles allow, beside every one holder", () => {
  // Variants the game still has; the two nobody selected are only in the recorded table.
  const live = NUMBERS.filter((number) => number !== 3 && number !== 6 && number < 8);

  for (const held of live) {
    for (const asked of live) {
      const game = newRoom();

      occupy(game, [undefined, variantAt(held)]);
      const { standing } = game.entityAssets.askForRoom(requestOf(asked));
      const granted = standing === undefined ? undefined : variantNumber(standing);

      // What is given never overlaps what is held; a request that overlaps nothing is given as asked.
      if (granted !== undefined) {
        assert.equal(recordedRegionsOverlap(held, granted), false, `${asked} beside ${held}`);
      }

      if (!recordedRegionsOverlap(held, asked)) {
        assert.equal(granted, asked, `${asked} beside ${held}`);
      }
    }
  }
});

test("the original frame-bottom table is the variants' widths", () => {
  assert.deepEqual(
    recordedVariantTable().map(({ width }) => width),
    ORIGINAL_FRAME_BOTTOMS,
  );
});
