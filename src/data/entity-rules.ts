/** Named immutable rules used directly by their subsystem. */
export const HEIGHT_LANE_OFFSETS = [126, 84, 42, 0] as const;
export const ASSET_ACTION_CHANNELS = [
  [4, 5, 255, 255],
  [6, 7, 255, 255],
  [12, 13, 14, 15],
  [8, 9, 10, 11],
  [8, 9, 255, 255],
  [10, 11, 255, 255],
  [4, 5, 6, 255],
  [4, 5, 6, 7],
  [1, 2, 3, 255],
  [0, 255, 255, 255],
] as const;
export const ASSET_FALLBACK_VARIANTS = [1, 0, 255, 255, 5, 4, 255, 255, 255, 255] as const;
export const ASSET_CONFLICT_MASKS = [187, 119, 227, 223, 155, 87, 255, 255, 0, 0, 0] as const;
export const ASSET_COLUMN_OFFSETS = [0, 24, 48, 72] as const;
export const FRAME_CELL_OFFSETS = [
  0, 1, 4, 7, 2, 5, 8, 3, 6, 9, 10, 14, 18, 22, 11, 15, 19, 23, 12, 16, 20, 24, 13, 17, 21, 25,
] as const;
export const FRAME_BORDER_MASKS = [
  1, 2, 4, 8, 16, 32, 64, 128, 7, 14, 28, 56, 112, 224, 6, 12, 24, 48, 96, 192, 0, 0, 0, 0, 0, 0,
] as const;
export const FACING_RELATIVE_OFFSETS = [33, 223] as const;
export const INTERACTION_DAMAGE_BY_DEFINITION = [
  0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 1, 2, 1, 2, 2, 2, 2, 1, 4, 3, 3, 2, 0, 0, 0,
] as const;
export const VERTICAL_MOTION_STEPS = [18, 14, 10, 6] as const;
export const REWARD_OPERANDS = [
  201, 150, 120, 100, 60, 10, 1, 111, 246, 92, 238, 92, 98, 198, 76, 93, 107, 117, 143, 0, 0, 0,
  245, 92, 107,
] as const;
export const VARIANT_TIMERS = [0, 27, 30, 30, 32, 32, 32, 32, 32, 32, 32] as const;
export const VARIANT_FRAME_BOTTOMS = [24, 24, 48, 48, 24, 24, 36, 48, 36, 12] as const;
