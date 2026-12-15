/** How long the impact sound lasts, measured from the original. */
export const NOISE_BURST_MILLISECONDS = 80;
/** The original impact uses 75 irregular pulses, rather than broadband white noise. */
export const IMPACT_PULSE_COUNT = 75;
const MIN_PULSE_MILLISECONDS = 0.05;
const MAX_PULSE_MILLISECONDS = 1.85;

/** Fill a Web Audio buffer with the impact's sustained, irregular pulse texture. */
export function fillImpactNoise(samples: Float32Array): void {
  const durations = Array.from(
    { length: IMPACT_PULSE_COUNT },
    () =>
      MIN_PULSE_MILLISECONDS + Math.random() * (MAX_PULSE_MILLISECONDS - MIN_PULSE_MILLISECONDS),
  );
  const total = durations.reduce((sum, duration) => sum + duration, 0);
  let elapsed = 0;
  let start = 0;

  // Normalize to the requested duration. Keep full strength to the end: an early
  // fade turns the original rough impact into a short, bright click.
  for (const duration of durations) {
    elapsed += duration;
    const end = Math.round((elapsed / total) * samples.length);
    const middle = Math.round((start + end) / 2);

    samples.fill(1, start, middle);
    samples.fill(-1, middle, end);
    start = end;
  }
}
