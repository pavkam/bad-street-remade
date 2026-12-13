/** Named immutable rules used directly by their subsystem. */
export const SPAN_EDGE_MASKS = [0, 128, 192, 224, 240, 248, 252, 254] as const;
export const EGA_SPRITE_COLORS = [
  0, 102, 85, 0, 34, 68, 153, 204, 187, 238, 221, 255, 170, 136, 119, 17,
] as const;
export const CGA_SPAN_PATTERNS = [
  0, 0, 132, 72, 21, 81, 0, 0, 34, 136, 128, 8, 35, 50, 204, 51, 48, 3, 102, 153, 213, 93, 85, 85,
  238, 187, 170, 170, 221, 119, 255, 255, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0,
] as const;
export const CGA_COLOR_LOOKUP = [
  0, 255, 34, 85, 17, 85, 170, 255, 85, 170, 238, 170, 85, 119, 119, 0, 0, 255, 136, 85, 136, 85,
  170, 255, 85, 0, 187, 170, 85, 221, 221, 0,
] as const;
