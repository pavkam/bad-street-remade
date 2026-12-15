import { SCENE_UNITS_PER_PIXEL } from '../world/projection.js';

/** A grid of sprite tiles that variants claim rectangles of. */
interface SpriteBudget {
  readonly name: 'shared' | 'player' | 'prop';
  /** The tile cell of the grid's top-left tile. */
  readonly firstCell: number;
  readonly tilesPerRow: number;
}

/** The rectangle of a budget's tiles that a variant claims. */
interface SpriteRegion {
  readonly budget: SpriteBudget;
  readonly row: number;
  readonly column: number;
  readonly rows: number;
  readonly columns: number;
}

export interface AssetVariantDefinition {
  readonly region: SpriteRegion;
  /** Sprite width in pixels. */
  readonly width: number;
  readonly heightLane: number;
  readonly spawnLane: number;
  /** Twice the width: linked anchors are measured in scene units. */
  readonly linkedAnchorWidth: number;
}

/**
 * Actor artwork is drawn from a shared pool of 26 tile cells (cells 10 to 25 hold the large
 * enemy sprites). An actor holds one artwork variant for as long as it exists. Variants 0 to 7
 * lay their pictures out over fixed rectangles of that pool, so two actors can coexist only when
 * their rectangles do not overlap. Variants 8 and 9 are drawn directly and use no shared cells.
 */
export const ArtworkVariant = {
  /** Tall narrow sprite on the left half of the large-sprite area. Pairs with `TallRight`. */
  TallLeft: 0,
  /** Right twin of `TallLeft`: the allocator falls back to it when `TallLeft` is taken (ALTERNATE_ARTWORK). */
  TallRight: 1,
  /** Wide sprite across the upper rows; speech bubbles use it. */
  UpperBand: 2,
  /**
   * No kind selects it: kept for the recorded fixtures only (tests/artwork-layout.test.mjs and the
   * entity-residue fixture cover variants 0 to 9, so the numbering has no hole).
   */
  LowerBand: 3,
  /** Ordinary enemy sprite on the lower left. Pairs with `LowerRight`. */
  LowerLeft: 4,
  /** Right twin of `LowerLeft`; see `TallRight`. */
  LowerRight: 5,
  /** No kind selects it; kept for the recorded fixtures only, like `LowerBand`. */
  ThreeColumns: 6,
  /** Covers the whole large-sprite area; the motorcyclist uses it. */
  FullField: 7,
  /** The player's own sprite. At most one actor can hold it. */
  Player: 8,
  /**
   * Thrown or attached prop: bomb, extra-life heart, mafioso blade, granny purse, karate hands,
   * gorilla arm or banana, basketball and the invisible projectile. At most one actor can hold
   * it, so a bomb and a heart (or any two props) can never exist together.
   */
  Prop: 9,
} as const;

/**
 * How each artwork variant claims the sprite budget. A budget is a grid of tiles; a variant claims a
 * rectangle of it, and two variants conflict when their rectangles in the same budget overlap. The
 * original keeps this as tile-cell numbers (first cell, rows, columns, stride); the cell arithmetic
 * lives in `artworkCells`, where the indexed picture still needs it.
 */

/** A sprite tile is 12 pixels wide; scene units are two per pixel. */
const TILE_WIDTH_PIXELS = 12;

/** Direct variants have no height lane; their pictures are placed from the actor's own height. */
export const NO_LANE = 255;
/** Width of one tile column in scene units; a cell's column offset counts these. */
export const TILE_COLUMN_UNITS = TILE_WIDTH_PIXELS * SCENE_UNITS_PER_PIXEL;

/** The shared large-sprite area: a 4 × 4 grid of tiles starting at tile cell 10. */
const SHARED_BUDGET: SpriteBudget = { name: 'shared', firstCell: 10, tilesPerRow: 4 };
/** The player's own sprite: a 3 × 3 grid of tiles starting at tile cell 1. */
const PLAYER_BUDGET: SpriteBudget = { name: 'player', firstCell: 1, tilesPerRow: 3 };
/** Props are a single tile at tile cell 0. */
const PROP_BUDGET: SpriteBudget = { name: 'prop', firstCell: 0, tilesPerRow: 1 };

/** Two tall columns side by side fill the field; `column` is 0 for the left pair, 2 for the right. */
function tallPair(column: 0 | 2): SpriteRegion {
  return { budget: SHARED_BUDGET, row: 0, column, rows: 4, columns: 2 };
}

/** A band four tiles wide and two rows tall; `row` is 0 for the upper band, 2 for the lower. */
function widePair(row: 0 | 2): SpriteRegion {
  return { budget: SHARED_BUDGET, row, column: 0, rows: 2, columns: 4 };
}

/** An ordinary enemy: two tiles wide and two rows tall in the lower half. */
function lowerQuad(column: 0 | 2): SpriteRegion {
  return { budget: SHARED_BUDGET, row: 2, column, rows: 2, columns: 2 };
}

const THREE_COLUMNS: SpriteRegion = {
  budget: SHARED_BUDGET,
  row: 0,
  column: 0,
  rows: 4,
  columns: 3,
};
const FULL_FIELD: SpriteRegion = { budget: SHARED_BUDGET, row: 0, column: 0, rows: 4, columns: 4 };
const PLAYER_SPRITE: SpriteRegion = {
  budget: PLAYER_BUDGET,
  row: 0,
  column: 0,
  rows: 3,
  columns: 3,
};
const PROP_SPRITE: SpriteRegion = { budget: PROP_BUDGET, row: 0, column: 0, rows: 1, columns: 1 };

/** A variant's sprite is as wide as its tile columns; its linked anchor is measured in scene units. */
function variant(region: SpriteRegion, lane: number): AssetVariantDefinition {
  const width = region.columns * TILE_WIDTH_PIXELS;

  return {
    region,
    width,
    heightLane: lane,
    spawnLane: lane,
    linkedAnchorWidth: region.columns * TILE_COLUMN_UNITS,
  };
}

/** Indexed by ArtworkVariant. */
export const ASSET_VARIANTS: readonly AssetVariantDefinition[] = [
  variant(tallPair(0), 3),
  variant(tallPair(2), 3),
  variant(widePair(0), 1),
  variant(widePair(2), 3),
  variant(lowerQuad(0), 3),
  variant(lowerQuad(2), 3),
  variant(THREE_COLUMNS, 3),
  variant(FULL_FIELD, 3),
  variant(PLAYER_SPRITE, NO_LANE),
  variant(PROP_SPRITE, NO_LANE),
];

/** Variants below this number share the tile-cell pool. */
export const SHARED_ARTWORK_VARIANT_COUNT = 8;
/** A free actor slot holds this value instead of a variant. */
export const NO_ARTWORK_VARIANT = 255;
/** Artwork cells belonging to no actor hold this owner. */
export const NO_OWNER = 255;

/** Variants are bytes and a free slot sets the high bit, so any value below 128 is a real variant. */
export function holdsArtwork(variant: number): boolean {
  return variant < 128;
}

/**
 * When a shared variant is taken, its twin is tried instead. The twin of `TallLeft` is
 * `TallRight` and the reverse, and likewise for the two ordinary enemy positions. Other
 * variants have no alternative.
 */
export const ALTERNATE_ARTWORK: Readonly<Partial<Record<number, number>>> = {
  [ArtworkVariant.TallLeft]: ArtworkVariant.TallRight,
  [ArtworkVariant.TallRight]: ArtworkVariant.TallLeft,
  [ArtworkVariant.LowerLeft]: ArtworkVariant.LowerRight,
  [ArtworkVariant.LowerRight]: ArtworkVariant.LowerLeft,
};

/** A shared variant's cells in the order they are assigned, with each cell's column offset. */
interface ArtworkCell {
  readonly cell: number;
  /** Pixel offset of the cell's column from the actor's left edge. */
  readonly columnOffset: number;
}

/** The tile cells a variant's rectangle covers, row by row, with each cell's column offset. */
export function artworkCells(variant: number): ArtworkCell[] {
  const definition = ASSET_VARIANTS[variant];

  if (!definition) {
    throw new RangeError(`Missing data at index ${String(variant)}`);
  }

  const { budget, row, column, rows, columns } = definition.region;
  const cells: ArtworkCell[] = [];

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

function regionsIntersect(first: SpriteRegion, second: SpriteRegion): boolean {
  return (
    first.budget === second.budget &&
    first.row < second.row + second.rows &&
    second.row < first.row + first.rows &&
    first.column < second.column + second.columns &&
    second.column < first.column + first.columns
  );
}

/** Whether two shared variants claim any of the same tiles, so cannot both be in use. */
export function artworkRegionsOverlap(first: number, second: number): boolean {
  const firstRegion = ASSET_VARIANTS[first]?.region;
  const secondRegion = ASSET_VARIANTS[second]?.region;

  return (
    firstRegion !== undefined &&
    secondRegion !== undefined &&
    regionsIntersect(firstRegion, secondRegion)
  );
}

/**
 * Whether an artwork variant's sprite channels end in the short action bank (channels below 8).
 * In the original channel table only the full-field variant lists channels 4 to 7; the others
 * end at a terminator or reach channels 8 to 15. The entity residue fixture pins variants 0 to 9.
 */
export function hasShortActionBank(variant: number): boolean {
  return variant === ArtworkVariant.FullField;
}

/**
 * The artwork cells whose owner and tile anything reads: the glyph 255 edge mask shows the tiles
 * of cells 0 to 3 and 10 to 13, and cell 0's owner places the prop's anchor. The renderer keeps
 * one owner record for each of them, in this order; the other 18 cells of the pool need none.
 */
export const EDGE_MASK_ARTWORK_CELLS = [0, 1, 2, 3, 10, 11, 12, 13] as const;

/** The position of an artwork cell's owner record, or undefined when nothing reads that cell. */
export function ownerRecordSlot(cell: number): number | undefined {
  const slot = (EDGE_MASK_ARTWORK_CELLS as readonly number[]).indexOf(cell);

  return slot < 0 ? undefined : slot;
}
