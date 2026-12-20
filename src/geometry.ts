import { validateBoolean, validateInteger, validateNumber, validateObject } from './utils.js';

/** Fallback for renderers without a viewport, including deterministic recordings. */
export const DefaultResolution = { width: 320, height: 200 } as const;

/** Display proportions shared by game frames and stills. */
export const DisplayAspectRatio = { width: 4, height: 3 } as const;

/** Horizontal positions wrap around two pages. Rows and stored anchors wrap on one. */
export const PAGE_WIDTH = 256;
/** Circumference of the street in world units. */
export const WORLD_WIDTH = 2 * PAGE_WIDTH;
/** Horizontal precision of pose and hit measurements. */
export const RULE_GRID_UNITS = 2;
/** World units covered by a sprite pixel at art scale one. */
export const UNITS_PER_ART_PIXEL = 2;
/** World units in one scrolling column. */
export const StreetColumnUnits = 8;
/** Width in columns of a complete view, including the opening scroll. */
export const PREFILL_COLUMNS = 40;

/** The shared left boundary for the street, sprites and player. */
export const STREET_LEFT_EDGE = 24;

/** The fixed logical rectangle used to project units, including the area behind the HUD. */
export const WorldView = {
  left: STREET_LEFT_EDGE,
  top: 50,
  width: PREFILL_COLUMNS * StreetColumnUnits,
  height: 200,
} as const;

/** Character cells in screen percentages. A line fits forty columns and the screen fits 25 rows. */
export const TextCell = { width: 2.5, height: 4 } as const;

/** The HUD overlays the top of the full-height street, in screen percentages. */
export const HUD_HEIGHT = 16;

/** Street five can scroll past the art. Column 233 repeats column 3 on the original panorama. */
const PANORAMA_LOOP_COLUMNS = 230;

/** World position of the first repeated panorama column. */
export const PanoramaRepeatX = PANORAMA_LOOP_COLUMNS * StreetColumnUnits;

/**
 * The two shared places in the street. A normal fighter takes one and a wide one takes both.
 * Player and prop footprints are measured separately in half-place increments.
 */
export const PLACES = [0, 1] as const;
const PLACE_WIDTH = 48;

/** Shared widths in world units for placement, projection and edge handling. */
export const UnitWidth = {
  onePlace: PLACE_WIDTH,
  bothPlaces: PLACES.length * PLACE_WIDTH,
  player: PLACE_WIDTH + PLACE_WIDTH / 2,
  prop: PLACE_WIDTH / 2,
} as const;

const VIEW_QUARTERS = 4;
const QUARTER_WIDTH = WorldView.width / VIEW_QUARTERS;
const PARTNER_BEARING_STEPS = 33;

/** The middle half of the play area, inclusive on the rule grid. */
export const CenterBand = {
  start: QUARTER_WIDTH,
  end: WorldView.width - QUARTER_WIDTH + RULE_GRID_UNITS,
  divide: WorldView.width / 2 - RULE_GRID_UNITS,
} as const;

/** Bearing ahead of a partner, measured in 33 steps of the rule grid. */
export const PARTNER_BEARING_UNITS = PARTNER_BEARING_STEPS * RULE_GRID_UNITS;
/** A projectile above this row leaves play. */
export const PROJECTILE_CEILING_ROW = 20;
/** Speech bubbles and transformations share this height above the street. */
export const OVERHEAD_HEIGHT = 84;
/** Props align their vertical anchor to this offset before wrapping. */
export const PROP_ANCHOR_ABOVE_ROW = 42;

/**
 * Where a pose's picture and its body are, relative to the unit. Everything is in world units: a
 * picture states its own resolution once, in its sheet (`PoseSheetOptions.artScale`), and only the
 * renderer turns world units back into the bitmap's pixels.
 */
export interface PoseGeometry {
  /**
   * Distance from the picture's left edge to the unit's origin when the pose faces right. Facing
   * left moves the origin to the mirrored point, a shift of the artwork width minus this.
   */
  readonly anchor: number;
  /**
   * Where the pose can be hit, as distances from the origin along the facing direction
   * (`near` to `far`) and as heights above the ground row (`floor` to `ceiling`), all in world units.
   */
  readonly hurt: {
    readonly near: number;
    readonly far: number;
    readonly floor: number;
    readonly ceiling: number;
  };
  /**
   * The picture's extent in world units, used to place it and to repaint what it covered. The
   * width and height are the bitmap's, scaled by the sheet's `artScale` (tests/unit-poses.test.mjs
   * checks every pose against its bitmap and lists the blank and exceptional poses); the tables
   * are built before any bitmap is decoded, so they state the numbers.
   */
  readonly drawn: {
    /** Gap from the origin to the picture's near edge when facing right. */
    readonly bearing: number;
    readonly width: number;
    /** Rows between the unit's ground row and the picture's lowest row. */
    readonly bottomInset: number;
    readonly height: number;
  };
}

/**
 * What a unit with no pose is measured by (it has none while its artwork changes). These are
 * fixed values for that case.
 */
export const UNINITIALIZED_POSE_GEOMETRY: PoseGeometry = {
  anchor: 384,
  // The box it is hit by.
  hurt: { near: 10, far: 34, floor: 24, ceiling: 80 },
  drawn: { bearing: 48, width: 0, bottomInset: 38, height: 25 },
};

/** Camera tracking releases one rule-grid step before each measured start threshold. */
export const CameraTracking = {
  walk: 190,
  run: 205,
  release: RULE_GRID_UNITS,
} as const;

/** The last column is the right boundary of a confined opponent. */
export const OPPONENT_RIGHT_EDGE = WorldView.left + WorldView.width - StreetColumnUnits;
/** A full double-width footprint beyond the right edge counts as the wrapped left side. */
export const OPPONENT_WRAPPED_LEFT_FROM = OPPONENT_RIGHT_EDGE + UnitWidth.bothPlaces;
/** The measured limit for the player's anchor, independent of the current pose. */
export const PLAYER_RIGHT_EDGE = 292;
/** Past the player's full width beyond that limit, resolve against the left edge. */
export const PLAYER_WRAPPED_LEFT_FROM = PLAYER_RIGHT_EDGE + UnitWidth.player;
/** The player's first motion brings this wrapped position to the left edge. */
export const PLAYER_START_X = 460;

/** Opponents return one rule step beyond the final column. */
export const REENTRY_FROM_RIGHT_X = OPPONENT_RIGHT_EDGE + StreetColumnUnits + RULE_GRID_UNITS;
/** The wrapped return is one rule step past the left boundary. */
export const REENTRY_FROM_LEFT_X = OPPONENT_WRAPPED_LEFT_FROM + RULE_GRID_UNITS;
/** Cut the ring halfway between the two return points when deciding which side a unit is on. */
export const OFFSCREEN_SPLIT_X = (REENTRY_FROM_RIGHT_X + REENTRY_FROM_LEFT_X) / 2;
const ENTRY_DISTANCE_FROM_SPLIT = 10;

/** A new opponent enters just before the split, walking left. */
export const ENTER_FROM_RIGHT_X = OFFSCREEN_SPLIT_X - ENTRY_DISTANCE_FROM_SPLIT;
/** A new opponent enters just after the split, walking right. */
export const ENTER_FROM_LEFT_X = OFFSCREEN_SPLIT_X + ENTRY_DISTANCE_FROM_SPLIT;
/** Hit extents use the midpoint of the second page, a different cut from facing. */
export const HIT_SEAM_X = PAGE_WIDTH + PAGE_WIDTH / 2;
/** Exit actions use an open interval extending a column beyond each return point. */
export const EXIT_BAND_START_X = REENTRY_FROM_RIGHT_X - StreetColumnUnits;
/** Upper bound of the exit band in projected coordinates. */
export const EXIT_BAND_END_X = REENTRY_FROM_LEFT_X + StreetColumnUnits;
/** A fighter clears the second page's entry limit strictly after this offset. */
export const SECOND_PAGE_ENTRY_LIMIT_UNITS = 37;

/** Ground row for walking units. */
export const STREET_ROW = 227;
/** Ground row of the player's standing pose. */
export const FLOOR_ROW = 236;

/** The two sides of the gap between the right and wrapped left edges. */
export type Side = 'left' | 'right';

/** Reject an invalid starting position before using it as a world coordinate. */
export function validateWorldX(x: number, name: string): void {
  validateInteger(x, name, 0, WORLD_WIDTH - 1);
}

/** Width of a panorama in columns when scaled to the full camera height. */
export function panoramaColumns(panorama: { width: number; height: number }): number {
  validateObject(panorama, 'panorama');
  validateInteger(panorama.width, 'panorama.width', 1);
  validateInteger(panorama.height, 'panorama.height', 1);

  return (panorama.width * WorldView.height) / panorama.height / StreetColumnUnits;
}

const SHAKE_ROWS = 4;
// Reveal at most half the art behind the HUD. A simultaneous impact must
// still leave room at the bottom of the screen for a standing opponent.
const JUMP_PAN_LIMIT = Math.min(
  (WorldView.height * HUD_HEIGHT) / 100 / 2,
  WorldView.top + WorldView.height - STREET_ROW - SHAKE_ROWS,
);

/** Visible part of the panorama. The camera tracks the column just beyond its right edge. */
export function streetView(
  worldColumn: number,
  shaken: boolean,
  jumpHeight = 0,
): { left: number; top: number; width: number; height: number } {
  validateInteger(worldColumn, 'worldColumn');
  validateBoolean(shaken, 'shaken');
  validateInteger(jumpHeight, 'jumpHeight');

  const rise = Math.min(JUMP_PAN_LIMIT, Math.round(jumpHeight / 2));

  return {
    left: (worldColumn - PREFILL_COLUMNS) * StreetColumnUnits,
    top: (shaken ? -SHAKE_ROWS : 0) - rise,
    width: WorldView.width,
    height: WorldView.height,
  };
}

/** Snap a world position down to its grid line. */
export function gridPosition(value: number, step: number): number {
  validateNumber(value, 'value');
  validateInteger(step, 'step', 1);

  return Math.floor(value / step) * step;
}

/** Horizontal or vertical bitmap extent in world units. */
export function artUnits(pixels: number, artScale: number): number {
  validateInteger(pixels, 'pixels');
  validateInteger(artScale, 'artScale', 1);

  return (pixels * UNITS_PER_ART_PIXEL) / artScale;
}

/** The second page holds units moving outside the first page's active area. */
export function isOffscreen(x: number): boolean {
  validateWorldX(x, 'x');

  return x >= PAGE_WIDTH;
}

/** The side a unit currently occupies, absent on the first page. */
export function offscreenSide(x: number): Side | undefined {
  if (!isOffscreen(x)) {
    return undefined;
  }

  return x >= OFFSCREEN_SPLIT_X ? 'right' : 'left';
}

/** Check the fighter's entry margin on the page it currently occupies. */
export function beyondEntryLimit(x: number): boolean {
  return isOffscreen(x) ? wrapPage(x) > SECOND_PAGE_ENTRY_LIMIT_UNITS : x < STREET_LEFT_EDGE;
}

/** Exit actions compare the last projected position, excluding both endpoints. */
export function inExitBand(projectedX: number): boolean {
  validateWorldX(projectedX, 'projectedX');

  return projectedX > EXIT_BAND_START_X && projectedX < EXIT_BAND_END_X;
}

/** Compare positions from the offscreen split so turning works across zero. */
export function isLeftOf(a: number, b: number): boolean {
  return worldCoordinate(a - OFFSCREEN_SPLIT_X) < worldCoordinate(b - OFFSCREEN_SPLIT_X);
}

/** Keep the player's facing-dependent anchor between the two edges. */
export function playerPosition(x: number, anchor: number): number {
  validateWorldX(x, 'x');
  validateInteger(anchor, 'anchor', 0, STREET_LEFT_EDGE);

  const position = worldCoordinate(x + anchor);

  if (position < STREET_LEFT_EDGE || position > PLAYER_WRAPPED_LEFT_FROM) {
    return STREET_LEFT_EDGE - anchor;
  }

  return position > PLAYER_RIGHT_EDGE ? PLAYER_RIGHT_EDGE - anchor : x;
}

/** Check the near edge first, including its wrapped range. */
export function crossedEdge(x: number, nearAnchor: number, farAnchor: number): Side | undefined {
  validateWorldX(x, 'x');
  validateInteger(nearAnchor, 'nearAnchor');
  validateInteger(farAnchor, 'farAnchor');

  const near = worldCoordinate(x + nearAnchor);

  if (near < STREET_LEFT_EDGE || near >= OPPONENT_WRAPPED_LEFT_FROM) {
    return 'left';
  }

  return worldCoordinate(x + farAnchor) >= OPPONENT_RIGHT_EDGE ? 'right' : undefined;
}

/** The street row less the height a unit hangs above it, or the player's floor row. */
export function standingRow(hangsAbove: number | undefined): number {
  return hangsAbove === undefined ? FLOOR_ROW : STREET_ROW - hangsAbove;
}

/**
 * A quantity reduced to the page, also for negative values: the one wrap that every sum of positions,
 * offsets, extent edges and rows goes through, so a sum past either edge comes back on the page.
 */
export function wrapPage(value: number): number {
  return wrap(value, PAGE_WIDTH);
}

/** A position reduced to the world, also for negative values. */
export function worldCoordinate(value: number): number {
  return wrap(value, WORLD_WIDTH);
}

function wrap(value: number, span: number): number {
  validateNumber(value, 'value');

  return ((value % span) + span) % span;
}

/** Speeds and the fractional part of x are kept in 256ths of a world unit (a unit fraction). */
const FRACTIONS_PER_UNIT = 256;

/** A speed in world units per tick as stored on a unit (`motion.speed`). */
export function toFractions(units: number): number {
  return units * FRACTIONS_PER_UNIT;
}

/** World units from a stored fraction quantity (`motion.speed` or `motion.fraction`). */
export function fromFractions(fractions: number): number {
  return fractions / FRACTIONS_PER_UNIT;
}

/** A byte holds this many values; a pending step is kept in one (`wrapStep`). */
const BYTE_VALUES = 256;
/** The first stored value that stands for a negative step. */
const HIGH_BIT = BYTE_VALUES / 2;

/**
 * A pending horizontal step (`horizontalDelta`) in world units: a whole number from -128 to 127.
 * Successive nudges and anchor corrections add to it and it wraps past either end (a step of 127
 * plus 1 becomes -128). Motion then moves the unit by the
 * step, except that a negative step moves one unit less far (see `pendingStepDistance`).
 */
export function wrapStep(value: number): number {
  const stored = value & (BYTE_VALUES - 1);

  return stored >= HIGH_BIT ? stored - BYTE_VALUES : stored;
}

/**
 * How far a pending step moves a unit: a negative step moves one world unit less far than it says, so a
 * step of -1 moves nothing and -128 moves -127.
 */
export function pendingStepDistance(step: number): number {
  return step < 0 ? step + 1 : step;
}
