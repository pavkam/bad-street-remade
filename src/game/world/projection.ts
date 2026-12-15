import { Screen } from '../rendering/screen.js';

/*
 * The one bridge between world space and screen space.
 *
 * World space is where actors live: `x` lies in a world 512 units wide that wraps, and a scene
 * column (two picture pixels, see `Screen`) is two units. Page space is the visible stretch of it:
 * positions relative to the page wrap at 256 (`wrapPage`). Rows count scene lines downward
 * from the top of the playfield and are byte-sized (`wrapPage`).
 * Screen space is the 320 × 200 picture (rendering/screen.ts). Nothing else converts between
 * them: a sprite reaches the picture only through `spriteOrigin` and the column scale below.
 */

/** World units across one scene column (an actor's "pixel"); picture pixels per column are `Screen.pixelsPerColumn`. */
export const SCENE_UNITS_PER_PIXEL = 2;
/**
 * The grid the game's rules measure positions on: an actor's place is cut down to a whole number of
 * these units before any rule compares it (the original counted whole scene columns). This is a
 * game rule, not a property of the artwork: a picture drawn at a finer resolution is still placed,
 * hit and compared on this grid. A hit boundary between two grid lines acts like the next line to
 * the right (see `interactionTable`).
 */
export const RULE_GRID_UNITS = 2;
/** The world wraps after this many units. */
export const WORLD_WIDTH = 512;
/** A page, and every byte-sized position, wraps after this many units. */
export const PAGE_WIDTH = 256;

/** World units to scene columns or the other way round, before any byte wrap. */
export function toWorldUnits(pixels: number): number {
  return pixels * SCENE_UNITS_PER_PIXEL;
}

/** Scene columns from world units (the inverse of `toWorldUnits`). */
export function toPixels(units: number): number {
  return units / SCENE_UNITS_PER_PIXEL;
}

/**
 * A quantity reduced to the page, also for negative values: the one wrap of every sum the original
 * held in a byte (positions, offsets, extent edges and rows alike).
 */
export function wrapPage(value: number): number {
  return ((value % PAGE_WIDTH) + PAGE_WIDTH) % PAGE_WIDTH;
}

/**
 * Whether place `a` is left of place `b`. On a ring there is no global left and right, so both are
 * measured from the point `cut` where the ring is cut open, and compared there; the original cuts it
 * at `OFFSCREEN_SPLIT_X`, between the street's two off-screen sides, so an actor leaving by one side
 * is never seen to jump to the other. Equal places are not left of each other.
 */
export function isLeftOf(a: number, b: number, cut: number): boolean {
  return worldCoordinate(a - cut) < worldCoordinate(b - cut);
}

/** A position reduced to the world, also for negative values. */
export function worldCoordinate(value: number): number {
  return ((value % WORLD_WIDTH) + WORLD_WIDTH) % WORLD_WIDTH;
}

/**
 * Where a sprite's anchor lies inside its image: the artwork is drawn this far left of and above
 * the entity's position. A sprite's extent is therefore offset by these margins in scene columns
 * and rows (the entity views keep their boxes in that offset space).
 */
export const SPRITE_ORIGIN = { columns: 12, rows: 50 } as const;

/** Picture pixels across a scene column. */
export function columnToPicture(columns: number): number {
  return columns * Screen.pixelsPerColumn;
}
