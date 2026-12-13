/** Named immutable rules used directly by their subsystem. */
export const MODULATION_CLEAR_MASKS = [254, 253, 251, 247, 239, 223, 191, 127] as const;
export const MODULATION_SET_MASKS = [1, 2, 4, 8, 16, 32, 64, 128] as const;
export const NOTE_PITCHES = [0, 12, 28, 45, 62, 81, 102, 123, 145, 169, 195, 221, 250] as const;
export const NOTE_DURATIONS = [2, 5, 8, 11, 17, 23, 35, 47, 71, 1, 3, 7, 6, 4, 1, 1] as const;
export const SPEAKER_VOLUME_DELAYS = [
  1, 1, 1, 1, 2, 3, 3, 4, 5, 13, 27, 43, 54, 163, 255, 255,
] as const;
