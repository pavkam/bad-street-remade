import { validateArray, validateInteger, validateNumber, validateObject } from '../utils.js';
import type { NoiseBurst, Part } from './index.js';

/** Check a track without starting its parts, which may run indefinitely. */
export function validateParts(parts: readonly Part[]): void {
  validateArray(parts, 'Track parts');

  if (parts.length === 0) {
    throw new RangeError('A track needs at least one part');
  }

  for (const part of parts) {
    if (typeof part !== 'function') {
      throw new TypeError('Each track part must be a function');
    }
  }
}

/** Check the whole mix before changing any oscillator. Zero denotes a silent part. */
export function validateFrequencies(frequencies: readonly number[]): void {
  validateArray(frequencies, 'Frequencies');

  for (const hz of frequencies) {
    validateNumber(hz, 'Frequency');

    if (hz < 0 || !Number.isFinite(Math.fround(hz))) {
      throw new RangeError('Frequency must be a non-negative Web Audio frequency');
    }
  }
}

const MAX_ARRAY_LENGTH = 0xffff_ffff;

/** A burst needs a positive duration and an ordered range of positive pulse lengths. */
export function validateNoise(noise: NoiseBurst): void {
  validateObject(noise, 'Noise burst');
  const { milliseconds, pulses, shortestPulseMilliseconds, longestPulseMilliseconds } = noise;

  validateNumber(milliseconds, 'Noise duration');
  validateInteger(pulses, 'Pulse count', 1, MAX_ARRAY_LENGTH);
  validateNumber(shortestPulseMilliseconds, 'Shortest pulse');
  validateNumber(longestPulseMilliseconds, 'Longest pulse');

  if (milliseconds <= 0) {
    throw new RangeError('Noise duration must be positive');
  }

  if (shortestPulseMilliseconds <= 0 || longestPulseMilliseconds < shortestPulseMilliseconds) {
    throw new RangeError('Pulse lengths must be positive and ordered from shortest to longest');
  }

  if (!Number.isFinite(longestPulseMilliseconds * pulses)) {
    throw new RangeError('Combined pulse lengths exceed the numeric range');
  }
}
