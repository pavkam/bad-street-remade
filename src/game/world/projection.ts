/*
 * The one bridge between world space and screen space.
 *
 * World space is where actors live: `x` lies in a world 512 units wide that wraps, and a scene
 * column is two units. A street column is another thing: the tile the camera scrolls the scenery
 * by (`STREET_COLUMN_UNITS`), which a panorama manifest's `columnWidth` counts and street landmarks
 * are placed in. Page space is the visible stretch of it:
 * positions relative to the page wrap around after 256 units (`wrapPage`). The y axis has one word:
 * a row is a place counted downward from the top of the 256-row page (`Entity.y`), and wraps the
 * same way (`wrapPage`): a sum that runs past the bottom of the page comes back in at the top. A
 * height is a number of rows upward from an actor's ground row, the row its feet stand on.
 * The picture is the renderer's: world units reach it through `unitsToPicture`
 * (rendering/screen.ts), and nothing in the world knows its resolution.
 */

/** World units across one scene column. */
export const UNITS_PER_COLUMN = 2;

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
/** A page, and every position and row measured on it, wraps around after this many units. */
export const PAGE_WIDTH = 256;

/**
 * A quantity reduced to the page, also for negative values: the one wrap that every sum of positions,
 * offsets, extent edges and rows goes through, so a sum past either edge comes back on the page.
 */
export function wrapPage(value: number): number {
  return ((value % PAGE_WIDTH) + PAGE_WIDTH) % PAGE_WIDTH;
}

/** A position reduced to the world, also for negative values. */
export function worldCoordinate(value: number): number {
  return ((value % WORLD_WIDTH) + WORLD_WIDTH) % WORLD_WIDTH;
}

/**
 * Where a sprite's anchor lies inside its image: the artwork is drawn this far left of and above
 * the entity's position. A sprite's extent is therefore offset by these margins in world units
 * and rows (the entity views keep their boxes in that offset space).
 */
export const SPRITE_ORIGIN = { units: 24, rows: 50 } as const;
