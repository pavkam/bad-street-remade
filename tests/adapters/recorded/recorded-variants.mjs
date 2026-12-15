// Test adapter: the fixtures recorded an artwork variant as a number (0 to 9, 255 for a free slot);
// the game refers to the variant's definition, undefined for a free slot.
import { firstPoseName, numberOfPose } from './pose-numbers.mjs';
import { ArtworkVariant, TILE_COLUMN_UNITS } from '../../../dist/game/entities/artwork-rules.js';

const SHARED = { name: 'shared', firstCell: 10, tilesPerRow: 4 };
const PLAYER = { name: 'player', firstCell: 1, tilesPerRow: 3 };
const PROP = { name: 'prop', firstCell: 0, tilesPerRow: 1 };

/** The recorded rectangle of tiles each variant claimed (rows and columns in tiles of its budget). */
const rectangle = (budget, row, column, rows, columns) => ({ budget, row, column, rows, columns });

/**
 * The ten variants in the order the fixtures numbered them, with the tile rectangle each laid its
 * picture over, as the original stored them (first cell, rows, columns, stride). Two of them no kind
 * selected, so the game no longer has them; the fixtures still index them (the entity-residue and
 * artwork-layout pins), so they are built here: the lower band, and the three-column variant. The
 * game's variants are footprints (halves and parts of the field); this table is the frozen tile
 * layout they must reproduce, and tests/artwork-layout.test.mjs compares the two.
 */
const LOWER_BAND = {
  footprint: { halves: 'both', parts: 'lower' },
  shared: true,
  width: 4 * TILE_COLUMN_UNITS,
  hangsAbove: 0,
  twin: undefined,
};
const THREE_COLUMNS = {
  // Three of four tile columns: it conflicts with every other variant, as the whole field does.
  footprint: { halves: 'both', parts: 'both' },
  shared: true,
  width: 3 * TILE_COLUMN_UNITS,
  hangsAbove: 0,
  twin: undefined,
};

export const ASSET_VARIANTS = [
  ArtworkVariant.TallLeft,
  ArtworkVariant.TallRight,
  ArtworkVariant.UpperBand,
  LOWER_BAND,
  ArtworkVariant.LowerLeft,
  ArtworkVariant.LowerRight,
  THREE_COLUMNS,
  ArtworkVariant.FullField,
  ArtworkVariant.Player,
  ArtworkVariant.Prop,
];

const RECORDED_REGIONS = [
  rectangle(SHARED, 0, 0, 4, 2),
  rectangle(SHARED, 0, 2, 4, 2),
  rectangle(SHARED, 0, 0, 2, 4),
  rectangle(SHARED, 2, 0, 2, 4),
  rectangle(SHARED, 2, 0, 2, 2),
  rectangle(SHARED, 2, 2, 2, 2),
  rectangle(SHARED, 0, 0, 4, 3),
  rectangle(SHARED, 0, 0, 4, 4),
  rectangle(PLAYER, 0, 0, 3, 3),
  rectangle(PROP, 0, 0, 1, 1),
];

/** The recorded tile rectangle of a variant. */
export function recordedRegion(variant) {
  return RECORDED_REGIONS[ASSET_VARIANTS.indexOf(variant)];
}

/** The tile cells of a variant's recorded rectangle, row by row, with each column offset. */
export function recordedCells(variant) {
  const { budget, row, column, rows, columns } = recordedRegion(variant);
  const cells = [];

  for (let y = row; y < row + rows; y++) {
    for (let x = column; x < column + columns; x++) {
      cells.push({
        cell: budget.firstCell + y * budget.tilesPerRow + x,
        columnOffset: (x - column) * TILE_COLUMN_UNITS,
      });
    }
  }

  return cells;
}

/** Whether two variants' recorded rectangles of the same budget share a tile. */
export function recordedRegionsOverlap(first, second) {
  const a = recordedRegion(first);
  const b = recordedRegion(second);

  return (
    a.budget === b.budget &&
    a.row < b.row + b.rows &&
    b.row < a.row + a.rows &&
    a.column < b.column + b.columns &&
    b.column < a.column + a.columns
  );
}

const FREE_SLOT = 255;

/** The definition of a recorded variant number (undefined for the free-slot value). */
export function variantAt(number) {
  return number === FREE_SLOT ? undefined : ASSET_VARIANTS[number];
}

/** The recorded number of a variant definition (255 for none). */
export function variantNumber(variant) {
  if (variant === undefined) {
    return FREE_SLOT;
  }

  const number = ASSET_VARIANTS.indexOf(variant);

  // An artwork the table does not hold (a renamed or custom variant) has no recorded number.
  if (number < 0) {
    throw new RangeError('The artwork is not one of the recorded variants');
  }

  return number;
}

/** The distance between two of the original's height lanes, in world units. */
const RECORDED_LANE_BAND = 42;

/**
 * The height lane the original recorded for a variant: lane 3 is the street line and each lane below
 * the number hangs one band higher; the byte for "no lane" is 255. The game keeps how far the
 * picture hangs above the street line instead.
 */
export function recordedLane({ hangsAbove }) {
  return hangsAbove === undefined ? 255 : 3 - hangsAbove / RECORDED_LANE_BAND;
}

/** The original's table of lane baselines once the lanes were filled: a band above each lane's ground row. */
export function recordedLaneBaselines(streetLineRow) {
  return [0, 1, 2, 3].map((lane) => streetLineRow - (4 - lane) * RECORDED_LANE_BAND);
}

/** The variant table as it was recorded: one record of the five measures per variant. */
export function recordedVariantTable() {
  // A variant holds its width in world units; the original recorded it in pixels, and the linked
  // anchor's width (scene units) was that width in world units.
  return ASSET_VARIANTS.map((variant, number) => ({
    region: RECORDED_REGIONS[number],
    width: variant.width / 2,
    heightLane: recordedLane(variant),
    spawnLane: recordedLane(variant),
    linkedAnchorWidth: variant.width,
  }));
}

/** The roles as they were recorded: each named its artwork variant by number. */
export function recordedRoles(roles) {
  // A role's first frame is its sheet's first pose in the global image order.
  return roles.map(({ artwork, sheet }) => ({
    assetVariant: variantNumber(artwork),
    firstFrame: numberOfPose({ kind: sheet, name: firstPoseName(sheet) }),
  }));
}

/** The value with every variant definition inside it replaced by its recorded number. */
export function recordedVariants(value) {
  const index = ASSET_VARIANTS.indexOf(value);

  if (index >= 0) {
    return index;
  }

  if (Array.isArray(value)) {
    return value.map(recordedVariants);
  }

  if (value === null || typeof value !== 'object') {
    return value;
  }

  return Object.fromEntries(
    Object.entries(value).map(([key, inner]) => [key, recordedVariants(inner)]),
  );
}
