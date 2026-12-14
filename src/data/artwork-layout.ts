/**
 * How each artwork variant claims the sprite budget. A budget is a grid of tiles; a variant claims a
 * rectangle of it, and two variants conflict when their rectangles in the same budget overlap. The
 * original keeps this as tile-cell numbers (first cell, rows, columns, stride); the cell arithmetic
 * lives in `artworkCells`, where the indexed picture still needs it.
 */
import { SCENE_UNITS_PER_PIXEL } from '../game/entities/coordinates.js';
import type { AssetVariantDefinition, SpriteBudget, SpriteRegion } from './types.js';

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
