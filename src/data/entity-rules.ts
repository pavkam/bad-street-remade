/** Named immutable rules used directly by their subsystem. */

/** Entities stand on one of four height lanes, each one lane band (42 rows) above the next. */
export const HEIGHT_LANE_COUNT = 4;
/** The row on which an actor of the lowest height lane starts; higher lanes start above it. */
export const STANDING_ROW = 227;
/** The row an actor starts on when its artwork variant has no height lane. */
export const SCENE_BASE_HEIGHT = 236;
export const FRAME_CELL_OFFSETS = [
  0, 1, 4, 7, 2, 5, 8, 3, 6, 9, 10, 14, 18, 22, 11, 15, 19, 23, 12, 16, 20, 24, 13, 17, 21, 25,
] as const;
/**
 * How far a linked actor's bearing point lies from its projected x: 33 pixels ahead when facing
 * right and 33 behind when facing left (the original stores the latter as 223, which is -33 on a
 * page of 256).
 */
export const LINKED_BEARING_DISTANCE = 33;
/** The rows an actor is moved by the vertical motion phase (0 to 3) it was given. */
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

export const VERTICAL_MOTION_STEPS = [18, 14, 10, 6] as const;
export const VARIANT_FRAME_BOTTOMS = [24, 24, 48, 48, 24, 24, 36, 48, 36, 12] as const;

/** Distance from a lane's baseline to the ground line of an actor standing in it. */
export const LANE_BAND_HEIGHT = 42;
