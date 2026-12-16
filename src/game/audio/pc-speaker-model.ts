/*
 * What one hears of the PC speaker's pitch, as three rules the score and the effects are measured
 * against (the numbers are measured from the recorded scores):
 *
 *  - A tone below three pitch bands (about 47 Hz) is not heard: the speaker stays silent.
 *  - A slide or a vibrato sounds like many short notes: the tone is struck anew each time the pitch
 *    moves into another band of `PITCH_BAND_HZ`, and pitches a whole number of bands apart sound alike.
 *  - A sweep wraps round at 256 bands, which is why a falling effect jumps back up an octave.
 *
 * `PITCH_BAND_HZ` is a measured number: no whole-number division of a clock gives it to the bit. Every
 * pitch a voice sounds is a whole number of `frequencyUnitHz` of the compiled score (measured from the recorded scores).
 */
import score from './compiled-score.js';

/** The width of one band of pitches that sound as one note. */
export const PITCH_BAND_HZ = 15.650051197720618;
/** The speaker is silent below this many bands. */
const SILENT_BELOW_BANDS = 3;

/** Below this the speaker is silent. */
export const AUDIBLE_FLOOR_HZ = SILENT_BELOW_BANDS * PITCH_BAND_HZ;

/** A sweep wraps round after this many bands. */
const SWEEP_WRAPS_AT_BANDS = 256;
const SWEEP_PERIOD_HZ = SWEEP_WRAPS_AT_BANDS * PITCH_BAND_HZ;

/** A pitch moved by a sweep: wrapped into the sweep's range, on the grid every pitch sits on. */
export function sweepFrequency(hz: number): number {
  const folded = hz % SWEEP_PERIOD_HZ;
  const positive = folded < 0 ? folded + SWEEP_PERIOD_HZ : folded;

  // Snap glides approached from either direction to the same measured frequency.
  const snapped = Math.round(positive / score.frequencyUnitHz) * score.frequencyUnitHz;

  return snapped === SWEEP_PERIOD_HZ ? 0 : snapped;
}

/**
 * The band a pitch is in. The half-step margin keeps exact band edges on their upper side even when
 * floating-point division rounds just below the whole band number.
 */
export function pitchBand(hz: number): number {
  return Math.floor((hz + score.frequencyUnitHz / 2) / PITCH_BAND_HZ);
}

/** Whether two pitches are a whole number of bands apart, which one hears as the same note. */
export function sameNoteWithinBands(firstHz: number, secondHz: number): boolean {
  const bands = (firstHz - secondHz) / PITCH_BAND_HZ;

  return Math.abs(bands - Math.round(bands)) < score.frequencyUnitHz / (2 * PITCH_BAND_HZ);
}
