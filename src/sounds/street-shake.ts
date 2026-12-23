import type { NoiseBurst } from '../audio/index.js';
import { cue, HIT } from './effects/cue.js';

/**
 * The hit of a frame that shakes: a low thump, a rounded body of noise and a short high crack. The length and
 * the pulses are those of the original's rough burst (measured on its recordings).
 */
export const streetShake: NoiseBurst = {
  milliseconds: 80,
  pulses: 75,
  shortestPulseMilliseconds: 0.05,
  longestPulseMilliseconds: 1.85,
  cue: cue('street-shake', HIT),
};
