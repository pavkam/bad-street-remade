import { requiredAt } from '../game/encoding.js';
import { ASSET_COLUMN_OFFSETS } from './entity-rules.js';
import { ArtworkVariant } from './artwork-variant.js';
import { ASSET_VARIANTS } from './entities.js';

export { ArtworkVariant };

/** Variants below this number share the tile-cell pool. */
export const SHARED_ARTWORK_VARIANT_COUNT = 8;
/** A free actor slot holds this value instead of a variant. */
export const NO_ARTWORK_VARIANT = 255;
/** Artwork cells belonging to no actor hold this owner. */
export const NO_OWNER = 255;
/** Direct variants have no height lane; their pictures are placed from the actor's own height. */
export const NO_LANE = 255;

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

const BYTE_MASK = 255;

/** A zero count in the data means 256, as in the original. */
function footprintCount(count: number): number {
  return count === 0 ? 256 : count;
}

/** Cells a variant occupies. */
export function artworkCells(variant: number): ArtworkCell[] {
  const footprint = ASSET_VARIANTS[variant];

  if (!footprint) {
    throw new RangeError(`Missing data at index ${String(variant)}`);
  }

  const cells: ArtworkCell[] = [];
  let first: number = footprint.firstCell;

  for (let row = 0; row < footprintCount(footprint.rows); row++) {
    let cell = first;

    for (let column = 0; column < footprintCount(footprint.columns); column++) {
      cells.push({ cell, columnOffset: requiredAt(ASSET_COLUMN_OFFSETS, column & BYTE_MASK) });
      cell = (cell + 1) & BYTE_MASK;
    }

    first = (first + footprint.cellStride) & BYTE_MASK;
  }

  return cells;
}

const sharedCells = Array.from(
  { length: SHARED_ARTWORK_VARIANT_COUNT },
  (_, variant) => new Set(artworkCells(variant).map(({ cell }) => cell)),
);

/** Whether two shared variants need any of the same tile cells, so cannot both be in use. */
export function artworkCellsOverlap(first: number, second: number): boolean {
  const cells = sharedCells[second];

  return [...(sharedCells[first] ?? [])].some((cell) => cells?.has(cell));
}

/**
 * Whether an artwork variant's sprite channels end in the short action bank (channels below 8).
 * In the original channel table only the full-field variant lists channels 4 to 7; the others
 * end at a terminator or reach channels 8 to 15. The entity residue fixture pins variants 0 to 9.
 */
export function hasShortActionBank(variant: number): boolean {
  return variant === ArtworkVariant.FullField;
}
