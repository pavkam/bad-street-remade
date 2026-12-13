/** Resolution measured by the frozen speaker requests. Keeping arithmetic on this
 * grid gives the same IEEE-754 hertz for glides approached from either direction. */
export const FREQUENCY_STEP_HZ = 0.061133012491096164;
export const REFRESH_BAND_HZ = 15.650051197720618;
export const AUDIBLE_FLOOR_HZ = 46.95015359316186;

/** Octave and modulation sweeps fold at this frequency in the authored effects. */
const SWEEP_PERIOD_HZ = 4006.413106616478;

export function sweepFrequency(hz: number): number {
  const folded = hz % SWEEP_PERIOD_HZ;
  const positive = folded < 0 ? folded + SWEEP_PERIOD_HZ : folded;

  return Math.round(positive / FREQUENCY_STEP_HZ) * FREQUENCY_STEP_HZ;
}

/** Frequencies a whole refresh band apart share a fine adjustment. */
export function sameRefreshOffset(firstHz: number, secondHz: number): boolean {
  const bands = (firstHz - secondHz) / REFRESH_BAND_HZ;

  return Math.abs(bands - Math.round(bands)) < 1e-10;
}
