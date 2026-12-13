import { FREQUENCY_STEP_HZ } from '../../data/music.js';

export const REFRESH_BAND_HZ = 15.650051197720618;
export const AUDIBLE_FLOOR_HZ = 46.95015359316186;

/** Octave and modulation sweeps fold at this frequency in the authored effects. */
const SWEEP_PERIOD_HZ = 4006.413106616478;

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
