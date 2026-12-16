/**
 * The logical picture: every frame of both profiles is drawn into one 320 × 200 grid of palette
 * indices, and presenters scale that picture to whatever they have (see viewport.ts).
 * Positions on it come from the regions below, never from literals at the point of use.
 *
 * Scene code counts horizontally in columns of `pixelsPerColumn` pixels (the unit the DOS
 * game's video memory is addressed in) and vertically in picture lines. World positions are another space again; they reach the
 * picture only through `world/projection.ts`.
 */

/** A rectangle in scene columns and picture lines; `right` and `bottom` are exclusive. */
export interface Region {
  readonly left: number;
  readonly right: number;
  readonly top: number;
  readonly bottom: number;
}

/** The part of `region` from line `top` down. */
export function below(region: Region, top: number): Region {
  return { ...region, top };
}

/** The part of `region` above line `bottom`. */
export function above(region: Region, bottom: number): Region {
  return { ...region, bottom };
}

const WIDTH = 320;
const HEIGHT = 200;
const PIXELS_PER_COLUMN = 2;
const TILE_SIZE = 8;
/** The status panel across the top; the street scrolls below it. */
const HUD_HEIGHT = 32;

const bounds: Region = {
  left: 0,
  right: WIDTH / PIXELS_PER_COLUMN,
  top: 0,
  bottom: HEIGHT,
};

/** The picture's pixels across the given scene columns. */
export function columnToPicture(columns: number): number {
  return columns * PIXELS_PER_COLUMN;
}

export const Screen = {
  width: WIDTH,
  height: HEIGHT,
  /** Pixels in the picture. */
  pixels: WIDTH * HEIGHT,
  /** Picture pixels across one scene column. (World units per column are in world/projection.ts.) */
  pixelsPerColumn: PIXELS_PER_COLUMN,
  /** Scene columns across the picture. */
  columns: bounds.right,
  /** Square tiles the picture is made of, and the grid they form. */
  tileSize: TILE_SIZE,
  tileColumns: WIDTH / TILE_SIZE,
  tileRows: HEIGHT / TILE_SIZE,
  /** The last picture line. */
  lastLine: HEIGHT - 1,
  /**
   * How much taller than wide a pixel of the DOS display appears (320 × 200 shown at 4:3), so
   * integer scaling stretches the picture's height by this factor relative to its width.
   */
  pixelAspect: 1.2,
  /** The whole picture. */
  bounds,
  /** The status panel: HUD rows are repainted separately and do not scroll. */
  hud: above(bounds, HUD_HEIGHT),
  /** Everything below the status panel: the scrolling street. */
  street: below(bounds, HUD_HEIGHT),
  /** The index of the first tile of the street in the grid, counting row by row. */
  streetFirstTile: (HUD_HEIGHT / TILE_SIZE) * (WIDTH / TILE_SIZE),
} as const;
