/** Named immutable rules used directly by their subsystem. */
export const HEIGHT_LANE_OFFSETS = [126, 84, 42, 0] as const;
export const ASSET_COLUMN_OFFSETS = [0, 24, 48, 72] as const;
export const FRAME_CELL_OFFSETS = [
  0, 1, 4, 7, 2, 5, 8, 3, 6, 9, 10, 14, 18, 22, 11, 15, 19, 23, 12, 16, 20, 24, 13, 17, 21, 25,
] as const;
/**
 * Where a linked actor's bearing point lies relative to its projected x, by its facing: 33 pixels
 * ahead when facing right and 33 behind when facing left (the original stores the latter as 223,
 * which is -33 on a page of 256).
 */
export const FACING_RELATIVE_OFFSETS = [33, -33] as const;
export const VERTICAL_MOTION_STEPS = [18, 14, 10, 6] as const;
export const VARIANT_TIMERS = [0, 27, 30, 30, 32, 32, 32, 32, 32, 32, 32] as const;
export const VARIANT_FRAME_BOTTOMS = [24, 24, 48, 48, 24, 24, 36, 48, 36, 12] as const;
