import type { NoiseBurst } from '../audio/index.js';

/** The rough burst of a frame that shakes (measured on the original's recordings). */
export const impact: NoiseBurst = {
  milliseconds: 80,
  pulses: 75,
  shortestPulseMilliseconds: 0.05,
  longestPulseMilliseconds: 1.85,
};
