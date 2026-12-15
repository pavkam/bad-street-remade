import { SCENE_UNITS_PER_PIXEL } from '../world/projection.js';

/**
 * Where a shared variant's picture sits in the field the enemies are drawn into. The field is two
 * halves side by side, and each half has an upper and a lower part. An ordinary enemy takes the lower
 * part of one half, a tall one a whole half, the speech bubble the upper part of both halves and the
 * motorcyclist everything. Two variants can be on screen together when no half-and-part is in both.
 */
export interface Footprint {
  readonly halves: 'left' | 'right' | 'both';
  readonly parts: 'upper' | 'lower' | 'both';
}

export interface AssetVariantDefinition {
  /** Where the picture sits; undefined for the direct variants (the player's and the prop's), which share nothing. */
  readonly footprint: Footprint | undefined;
  /** The variant's width in world units. */
  readonly width: number;
  /** The lane its height frame follows; undefined for the direct variants, placed from the actor's own height. */
  readonly heightLane: number | undefined;
  readonly spawnLane: number | undefined;
  /** Whether the variant lays its picture over the shared field (the player and props do not). */
  readonly shared: boolean;
  /** The variant tried instead when this one is taken; shared variants of a pair have one. */
  readonly twin: AssetVariantDefinition | undefined;
}

/** A sprite tile is 12 pixels wide; scene units are two per pixel. */
const TILE_WIDTH_PIXELS = 12;

/** Width of one tile column in scene units; a cell's column offset counts these. */
export const TILE_COLUMN_UNITS = TILE_WIDTH_PIXELS * SCENE_UNITS_PER_PIXEL;

/** The field is four tile columns wide and a half is two. */
const FIELD_WIDTH = 4 * TILE_COLUMN_UNITS;
const HALF_WIDTH = FIELD_WIDTH / 2;

/** The tile cells of the pictures (the edge mask reads some of them; see `artworkCells`). */
const SHARED_FIRST_CELL = 10;
const SHARED_TILES_PER_ROW = 4;
const PLAYER_FIRST_CELL = 1;
const PLAYER_TILES_PER_ROW = 3;
const PROP_CELL = 0;

/** The measures of a variant besides its twin. */
type VariantMeasures = Omit<AssetVariantDefinition, 'twin'>;

function sharedMeasures(footprint: Footprint, lane: number): VariantMeasures {
  return {
    footprint,
    width: footprint.halves === 'both' ? FIELD_WIDTH : HALF_WIDTH,
    heightLane: lane,
    spawnLane: lane,
    shared: true,
  };
}

/** A variant with no alternative. */
function variant(footprint: Footprint, lane: number): AssetVariantDefinition {
  return { ...sharedMeasures(footprint, lane), twin: undefined };
}

/** A variant drawn directly: it shares nothing, and at most one actor holds it. */
function direct(width: number): AssetVariantDefinition {
  return {
    footprint: undefined,
    width,
    heightLane: undefined,
    spawnLane: undefined,
    shared: false,
    twin: undefined,
  };
}

/**
 * Two shared variants that stand in for each other: when one is taken the allocator tries the
 * other. They are built together so each can name the other without either being changed later.
 */
function twinVariants(
  firstFootprint: Footprint,
  secondFootprint: Footprint,
  lane: number,
): readonly [AssetVariantDefinition, AssetVariantDefinition] {
  const first: AssetVariantDefinition = {
    ...sharedMeasures(firstFootprint, lane),
    get twin(): AssetVariantDefinition {
      return second;
    },
  };
  const second: AssetVariantDefinition = {
    ...sharedMeasures(secondFootprint, lane),
    get twin(): AssetVariantDefinition {
      return first;
    },
  };

  return [first, second];
}

/** The two tall columns, and the two ordinary enemy positions, are each other's twin. */
const [TALL_LEFT, TALL_RIGHT] = twinVariants(
  { halves: 'left', parts: 'both' },
  { halves: 'right', parts: 'both' },
  3,
);
const [LOWER_LEFT, LOWER_RIGHT] = twinVariants(
  { halves: 'left', parts: 'lower' },
  { halves: 'right', parts: 'lower' },
  3,
);

/**
 * Actor artwork is drawn into a shared field. An actor holds one artwork variant for as long as it
 * exists. Two shared variants can be on screen together only when their footprints do not overlap.
 * The player and the prop are drawn directly and share nothing. The original also had a lower band
 * and a three-column variant that no kind selected; docs/removed-actor-routines.md records their
 * removal.
 */
export const ArtworkVariant = {
  /** Tall narrow sprite on the left half of the field. Pairs with `TallRight`. */
  TallLeft: TALL_LEFT,
  /** Right twin of `TallLeft`: the allocator falls back to it when `TallLeft` is taken. */
  TallRight: TALL_RIGHT,
  /** Wide sprite across the upper part; speech bubbles use it. */
  UpperBand: variant({ halves: 'both', parts: 'upper' }, 1),
  /** Ordinary enemy sprite on the lower left. Pairs with `LowerRight`. */
  LowerLeft: LOWER_LEFT,
  /** Right twin of `LowerLeft`; see `TallRight`. */
  LowerRight: LOWER_RIGHT,
  /** Covers the whole field; the motorcyclist uses it. */
  FullField: variant({ halves: 'both', parts: 'both' }, 3),
  /** The player's own sprite. At most one actor can hold it. */
  Player: direct(3 * TILE_COLUMN_UNITS),
  /**
   * Thrown or attached prop: bomb, extra-life heart, mafioso blade, granny purse, karate hands,
   * gorilla arm or banana, basketball and the invisible projectile. At most one actor can hold
   * it, so a bomb and a heart (or any two props) can never exist together.
   */
  Prop: direct(TILE_COLUMN_UNITS),
} as const;

/** Whether two shared variants claim any of the same part of the field, so cannot both be in use. */
export function footprintsOverlap(first: Footprint, second: Footprint): boolean {
  return (
    (first.halves === 'both' || second.halves === 'both' || first.halves === second.halves) &&
    (first.parts === 'both' || second.parts === 'both' || first.parts === second.parts)
  );
}

/**
 * Where a variant can be placed beside the ones held, or who blocks it. A shared variant is blocked
 * by any held shared variant whose footprint overlaps it, including its own; a direct variant (the
 * player's or a prop's) only by another holder of the same one. When the variant is blocked its twin
 * is tried (the other half of the field), and the blockers of both tries are named.
 */
export function placeVariant<
  Holder extends { readonly artwork: AssetVariantDefinition | undefined },
>(
  requested: AssetVariantDefinition,
  held: readonly Holder[],
): { placed: AssetVariantDefinition | undefined; blockers: Holder[] } {
  const blockers: Holder[] = [];

  for (const attempt of requested.twin === undefined ? [requested] : [requested, requested.twin]) {
    const here = held.filter(({ artwork }) =>
      artwork === undefined
        ? false
        : attempt.shared
          ? artwork.shared && artworkRegionsOverlap(artwork, attempt)
          : artwork === attempt,
    );

    if (here.length === 0) {
      return { placed: attempt, blockers: [] };
    }

    blockers.push(...here.filter((holder) => !blockers.includes(holder)));
  }

  return { placed: undefined, blockers };
}

/** Whether two shared variants claim any of the same tiles, so cannot both be in use. */
export function artworkRegionsOverlap(
  first: AssetVariantDefinition,
  second: AssetVariantDefinition,
): boolean {
  return (
    first.footprint !== undefined &&
    second.footprint !== undefined &&
    footprintsOverlap(first.footprint, second.footprint)
  );
}

/** One tile cell of a variant's picture with the column offset of the cell from the picture's left edge. */
interface ArtworkCell {
  readonly cell: number;
  /** Offset of the cell's column from the actor's left edge, in scene units. */
  readonly columnOffset: number;
}

/** The tile cells a variant's picture covers, row by row, with each cell's column offset. */
export function artworkCells(variant: AssetVariantDefinition): ArtworkCell[] {
  const { footprint } = variant;

  if (footprint === undefined) {
    // The direct variants: the player's three-by-three tiles and the prop's one.
    const [first, perRow, rows, columns] =
      variant === ArtworkVariant.Player
        ? [PLAYER_FIRST_CELL, PLAYER_TILES_PER_ROW, 3, 3]
        : [PROP_CELL, 1, 1, 1];

    return cellRectangle(first, perRow, 0, rows, 0, columns);
  }

  const firstColumn = footprint.halves === 'right' ? 2 : 0;
  const columns = footprint.halves === 'both' ? 4 : 2;
  const firstRow = footprint.parts === 'lower' ? 2 : 0;
  const rows = footprint.parts === 'both' ? 4 : 2;

  return cellRectangle(
    SHARED_FIRST_CELL,
    SHARED_TILES_PER_ROW,
    firstRow,
    rows,
    firstColumn,
    columns,
  );
}

function cellRectangle(
  firstCell: number,
  tilesPerRow: number,
  row: number,
  rows: number,
  column: number,
  columns: number,
): ArtworkCell[] {
  const cells: ArtworkCell[] = [];

  for (let y = row; y < row + rows; y++) {
    for (let x = column; x < column + columns; x++) {
      cells.push({
        cell: firstCell + y * tilesPerRow + x,
        columnOffset: (x - column) * TILE_COLUMN_UNITS,
      });
    }
  }

  return cells;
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
