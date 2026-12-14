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
export const VERTICAL_MOTION_STEPS = [18, 14, 10, 6] as const;
export const VARIANT_FRAME_BOTTOMS = [24, 24, 48, 48, 24, 24, 36, 48, 36, 12] as const;
