/*
 * How the PC speaker the game was written for answers a requested frequency, as numbers the score
 * and the effects are measured against. The speaker's timer divides its clock by a whole number;
 * the game's tones are the frequencies that division yields, which is why a tone moves in steps
 * (`FREQUENCY_STEP_HZ`, measured from the recorded scores) and why a sound refreshes when the tone
 * crosses a band.
 *
 *  - REFRESH_BAND_HZ: the width of one band of frequencies that share a setting of the speaker,
 *    measured from the recordings. It is not a whole divisor of the timer clock (1,193,182 Hz divided
 *    by a whole number does not give it to the bit), so it stays a measured number.
 *  - AUDIBLE_FLOOR_HZ: below three bands the speaker makes no tone. Exactly three bands.
 *  - SWEEP_PERIOD_HZ: an octave or modulation sweep folds at 256 bands. Exactly 256 bands.
 *
 * The last two are written as their multiples; both are bit-identical to the numbers they replace
 * (`tests/pc-speaker-model.test.mjs`).
 */
import { FREQUENCY_STEP_HZ } from './music.js';

export const REFRESH_BAND_HZ = 15.650051197720618;
export const AUDIBLE_FLOOR_HZ = 3 * REFRESH_BAND_HZ;

/** Octave and modulation sweeps fold at this frequency in the authored effects. */
const SWEEP_PERIOD_HZ = 256 * REFRESH_BAND_HZ;

export function sweepFrequency(hz: number): number {
  const folded = hz % SWEEP_PERIOD_HZ;
  const positive = folded < 0 ? folded + SWEEP_PERIOD_HZ : folded;

  // Snap glides approached from either direction to the same measured frequency.
  const snapped = Math.round(positive / FREQUENCY_STEP_HZ) * FREQUENCY_STEP_HZ;

  return snapped === SWEEP_PERIOD_HZ ? 0 : snapped;
}

/** The half-step margin keeps exact band edges on their upper side even when
 * floating-point division rounds just below the integral band number. */
export function refreshBand(hz: number): number {
  return Math.floor((hz + FREQUENCY_STEP_HZ / 2) / REFRESH_BAND_HZ);
}

/** Frequencies a whole refresh band apart share the same settling adjustment. */
export function sameRefreshOffset(firstHz: number, secondHz: number): boolean {
  const bands = (firstHz - secondHz) / REFRESH_BAND_HZ;

  return Math.abs(bands - Math.round(bands)) < FREQUENCY_STEP_HZ / (2 * REFRESH_BAND_HZ);
}
