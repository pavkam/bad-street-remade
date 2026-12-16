import { GameParameters } from '../parameters.js';

/** How long the impact sound lasts. */
export const NOISE_BURST_MILLISECONDS = GameParameters.audio.impact.milliseconds;

/** Fill a Web Audio buffer with the impact's sustained, irregular pulse texture. */
export function fillImpactNoise(samples: Float32Array): void {
  const { pulses, shortestPulseMilliseconds, longestPulseMilliseconds } =
    GameParameters.audio.impact;
  const durations = Array.from(
    { length: pulses },
    () =>
      shortestPulseMilliseconds +
      Math.random() * (longestPulseMilliseconds - shortestPulseMilliseconds),
  );
  const total = durations.reduce((sum, duration) => sum + duration, 0);
  let elapsed = 0;
  let start = 0;

  // Normalize to the requested duration. Keep full strength to the end: an early
  // fade turns the rough impact into a short, bright click.
  for (const duration of durations) {
    elapsed += duration;
    const end = Math.round((elapsed / total) * samples.length);
    const middle = Math.round((start + end) / 2);

    samples.fill(1, start, middle);
    samples.fill(-1, middle, end);
    start = end;
  }
}
