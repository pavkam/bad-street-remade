// Test adapter: the fixtures recorded the sprite budget as ten artwork variants numbered 0 to 9 (255 for a
// free slot) with a tile rectangle each; the game now has sizes and places (src/game/entities/street-room.ts).
// This adapter names the recorded numbers in the game's words, keeps the frozen tile layout the variants
// had, and gives the two variants the game no longer has (3, the lower band, and 6, the three columns)
// sizes of their own so the pins that sweep all ten still run through the game's room.
import { firstPoseName, numberOfPose } from './pose-numbers.mjs';
import { EntityKind } from '../../../dist/game/entities/kinds.js';
import { SIZE_MEASURES, standingOf } from '../../../dist/game/entities/street-room.js';

export const TILE_COLUMN_UNITS = 24;

// The two variants no kind selected, as sizes: the lower band takes the floor of both places and nothing
// above, the three columns take everything like the whole street. Registered here, for the tests only.
export const LOWER_BAND = 'recorded-lower-band';
export const THREE_COLUMNS = 'recorded-three-columns';
SIZE_MEASURES[LOWER_BAND] = {
  width: 4 * TILE_COLUMN_UNITS,
  hangsAbove: 0,
  usesRoom: true,
  places: 2,
  topRow: 'none',
  whenDenied: 'waits',
  why: 'recorded variant 3',
};
SIZE_MEASURES[THREE_COLUMNS] = {
  width: 3 * TILE_COLUMN_UNITS,
  hangsAbove: 0,
  usesRoom: true,
  places: 2,
  topRow: 'both places',
  whenDenied: 'waits',
  why: 'recorded variant 6',
};

const SHARED = { name: 'shared', firstCell: 10, tilesPerRow: 4 };
const PLAYER = { name: 'player', firstCell: 1, tilesPerRow: 3 };
const PROP = { name: 'prop', firstCell: 0, tilesPerRow: 1 };

/** The recorded rectangle of tiles each variant claimed (rows and columns in tiles of its budget). */
const rectangle = (budget, row, column, rows, columns) => ({ budget, row, column, rows, columns });

/**
 * The ten variants in the order the fixtures numbered them, as the standing each stands for: a
 * request that names a size and the place it tries first.
 */
export const RECORDED_STANDINGS = [
  standingOf('tall', 0),
  standingOf('tall', 1),
  standingOf('wide'),
  standingOf(LOWER_BAND),
  standingOf('ordinary', 0),
  standingOf('ordinary', 1),
  standingOf(THREE_COLUMNS),
  standingOf('motorcyclist'),
  standingOf('player'),
  standingOf('prop'),
];

/** The recorded variants as the game's standings, in recorded order (the name moves and tests know them by). */
export const ASSET_VARIANTS = RECORDED_STANDINGS;

const SPEECH_BUBBLE_NUMBER = 2;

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

/** The recorded number of a standing, of a request that names one (a size and the place first tried), or of nothing (255). */
export function variantNumber(held) {
  if (held === undefined) {
    return FREE_SLOT;
  }

  const { size } = held;
  const place = 'place' in held ? held.place : held.prefer;

  if (size === 'bubble') {
    return SPEECH_BUBBLE_NUMBER;
  }

  const number = RECORDED_STANDINGS.findIndex(
    (standing) =>
      standing.size === size && (standing.place === undefined || standing.place === (place ?? 0)),
  );

  // A size the table does not hold (a renamed or custom one) has no recorded number.
  if (number < 0) {
    throw new RangeError('The size is not one of the recorded variants');
  }

  return number;
}

/** The recorded tile rectangle of a variant (by number, standing or request). */
export function recordedRegion(variant) {
  return RECORDED_REGIONS[typeof variant === 'number' ? variant : variantNumber(variant)];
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

/**
 * The standing of a recorded variant number (undefined for the free-slot value). Variant 2 is the
 * one picture of the speech bubble and of a transformed actor's wide picture: the role tells which.
 */
export function variantAt(number, role) {
  if (number === FREE_SLOT) {
    return undefined;
  }

  return number === SPEECH_BUBBLE_NUMBER && role === EntityKind.SpeechBubble
    ? standingOf('bubble')
    : RECORDED_STANDINGS[number];
}

/** The request a recorded variant number stands for (the size and the place it tries first). */
export function requestOf(number) {
  const { size, place } = RECORDED_STANDINGS[number];

  return place === undefined ? { size } : { size, prefer: place };
}

/** The distance between two of the original's height lanes, in world units. */
const RECORDED_LANE_BAND = 42;

/**
 * The height lane the original recorded for a variant: lane 3 is the street line and each lane below
 * the number hangs one band higher; the byte for "no lane" is 255. The game keeps how far the
 * picture hangs above the street line instead.
 */
export function recordedLane(variant) {
  const { hangsAbove } =
    SIZE_MEASURES[(typeof variant === 'number' ? RECORDED_STANDINGS[variant] : variant).size];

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
  return RECORDED_STANDINGS.map((standing, number) => ({
    region: RECORDED_REGIONS[number],
    width: SIZE_MEASURES[standing.size].width / 2,
    heightLane: recordedLane(standing),
    spawnLane: recordedLane(standing),
    linkedAnchorWidth: SIZE_MEASURES[standing.size].width,
  }));
}

/** The roles as they were recorded: each named its artwork variant by number. */
export function recordedRoles(roles) {
  // A role's first frame is its sheet's first pose in the global image order.
  return roles.map(({ size, sheet }) => ({
    assetVariant: variantNumber({ size }),
    firstFrame: numberOfPose({ kind: sheet, name: firstPoseName(sheet) }),
  }));
}

/** Whether a value is a standing or a request for a size: an object with a size, and maybe a place or the place to try first. */
function isSizeValue(value) {
  const keys = value !== null && typeof value === 'object' ? Object.keys(value) : [];

  return (
    keys.length > 0 &&
    keys.every((key) => key === 'size' || key === 'prefer' || key === 'place') &&
    typeof value.size === 'string' &&
    value.size in SIZE_MEASURES
  );
}

/** The value with every standing and request for a size inside it replaced by its recorded number. */
export function recordedVariants(value) {
  if (isSizeValue(value)) {
    return variantNumber(value);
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
