import { ArtworkVariant } from './artwork-variant.js';
import { ASSET_VARIANTS, NO_LANE, TILE_COLUMN_UNITS } from './artwork-layout.js';
import type { SpriteRegion } from './types.js';

export { ArtworkVariant, NO_LANE };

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
export interface ArtworkCell {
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
