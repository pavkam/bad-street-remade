/*
 * Places and measures in the world, and where they wrap.
 *
 * World space is where actors live. Its words, from small to large (the unit is the one measure
 * the rules use; every other word below is a count of units):
 *
 * | word          | units | what it is                                                            |
 * | ------------- | ----: | --------------------------------------------------------------------- |
 * | unit          |     1 | the measure of `x`, reaches, widths and every authored distance        |
 * | rule grid     |     2 | what positions are cut down to before a rule compares them            |
 * | scene column  |     2 | what the picture is drawn in (`UNITS_PER_COLUMN`)                     |
 * | street column |     8 | what the camera scrolls the scenery by and street landmarks count     |
 * |               |       | (`STREET_COLUMN_UNITS`; a panorama manifest's `columnWidth`)          |
 * | page          |   256 | half the world: positions and rows measured on it wrap (`wrapPage`)  |
 * | world         |   512 | two pages: `x` wraps here (`worldCoordinate`)                         |
 *
 * The y axis has one word:
 * a row is a place counted downward from the top of the 256-row page (`Entity.y`), and wraps the
 * same way (`wrapPage`): a sum that runs past the bottom of the page comes back in at the top. A
 * height is a number of rows upward from an actor's ground row, the row its feet stand on.
 * The picture is the renderer's: world units reach it through `unitsToPicture`
 * (rendering/drawing.ts), and nothing in the world knows its resolution.
 *
 * The original kept a page quantity in one byte, which is why the page is 256 wide, and the rules keep
 * the wrap because play reaches it: measured on the recorded tapes (an instrumented build over all 144
 * replays), where an actor's extent or entry limit crosses a page edge, where a mirrored pose is
 * shifted, where a hit's reach is added to a ground row, and where a thrown object's random height is
 * added. No tape reaches it at a spawn on the lane edge or past animation frame 127 (the poses now
 * state the hurt box the original read there).
 */

/** World units across one scene column. */
export const UNITS_PER_COLUMN = 2;
/** Units across one street column: the camera scrolls whole columns of scenery. */
export const STREET_COLUMN_UNITS = 8;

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

/** Speeds and the fractional part of x are kept in 256ths of a world unit (a unit fraction). */
const FRACTIONS_PER_UNIT = 256;

/** A speed in world units per tick as stored on an entity (`motion.speed`). */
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
 * plus 1 becomes -128), as the original's one-byte step did. Motion then moves the actor by the
 * step, except that a negative step moves one unit less far (see `pendingStepDistance`).
 */
export function wrapStep(value: number): number {
  const stored = value & (BYTE_VALUES - 1);

  return stored >= HIGH_BIT ? stored - BYTE_VALUES : stored;
}

/**
 * How far a pending step moves an actor: a negative step moves one unit less far than it says, so a
 * step of -1 moves nothing and -128 moves -127 (the original read a stored 128 to 255 as the value
 * minus 255 rather than minus 256).
 */
export function pendingStepDistance(step: number): number {
  return step < 0 ? step + 1 : step;
}
