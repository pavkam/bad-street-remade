/** The soundtrack's pitch values are linear frequency units. */
export const PITCH_TO_HERTZ = 1_193_181.6666666667 / 19_517_796;
export const MIN_AUDIBLE_PITCH = 768;
/** Original impact bursts last about 75–81 ms in the measured timing profile. */
export const NOISE_BURST_MILLISECONDS = 80;
/** Coarse/fine pitch changes each extend the original voice's audible refresh. */
export const PITCH_COMPONENT_RANGE = 256;

export function frequencyForPitch(pitch: number): number {
  return pitch * PITCH_TO_HERTZ;
}
