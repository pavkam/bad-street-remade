import type { NoiseBurst, Part } from './index.js';

/** Reject null, arrays and primitive values before reading an options object. */
export function validateObject(value: unknown, name: string): void {
  if (typeof value !== 'object' || value === null || Array.isArray(value)) {
    throw new TypeError(`${name} must be an object`);
  }
}

/** Check an array supplied by a caller without losing the element type of a readonly array. */
export function validateArray(value: unknown, name: string): void {
  if (!Array.isArray(value)) {
    throw new TypeError(`${name} must be an array`);
  }
}

/** Check numeric arguments before arithmetic can coerce strings or propagate NaN. */
export function validateNumber(value: number, name: string): void {
  if (typeof value !== 'number') {
    throw new TypeError(`${name} must be a number`);
  }

  if (!Number.isFinite(value)) {
    throw new RangeError(`${name} must be finite`);
  }
}

/** Check a whole-number count or pitch against its inclusive bounds. */
export function validateInteger(
  value: number,
  name: string,
  minimum = 0,
  maximum = Number.MAX_SAFE_INTEGER,
): void {
  validateNumber(value, name);

  if (!Number.isSafeInteger(value) || value < minimum || value > maximum) {
    throw new RangeError(
      `${name} must be an integer between ${String(minimum)} and ${String(maximum)}`,
    );
  }
}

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
