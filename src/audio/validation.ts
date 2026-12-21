import { validateArray, validateInteger, validateNumber, validateObject } from '../utils.js';
import type { Mixing, NoiseBurst, Part, Voicing } from './index.js';
import { AUDIO_INTERVAL_MS } from './time.js';

/** Check a track without starting its parts, which may run indefinitely. */
export function validateParts(parts: readonly Part[]): void {
  validateArray(parts, 'parts');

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
export function validateFrequencies(frequencies: readonly number[], voicing?: Voicing): void {
  validateArray(frequencies, 'frequencies');

  if (voicing !== undefined) {
    validateVoicing(voicing, frequencies.length);
  }

  for (const hz of frequencies) {
    validateNumber(hz, 'hz');

    if (hz < 0 || !Number.isFinite(Math.fround(hz))) {
      throw new RangeError('Frequency must be a non-negative Web Audio frequency');
    }
  }
}

/** The most an effect can be raised or lowered against the others. */
const MAX_GAIN_DB = 12;

/** A priority is a whole rank above the music; a duck turns down by a number of decibels. */
export function validateMixing({ priority, duckDb }: Partial<Mixing>): void {
  if (priority !== undefined) {
    validateInteger(priority, 'priority', 0);
  }

  if (duckDb !== undefined) {
    validateNumber(duckDb, 'duckDb');

    if (duckDb < 0) {
      throw new RangeError('duckDb cannot be negative');
    }
  }
}

/** A bend must settle before the next chord. Every part keeps its own oscillator. */
export function validateVoicing(voicing: Voicing, parts: number): void {
  validateObject(voicing, 'voicing');
  validateNumber(voicing.bendMs, 'bendMs');
  validateArray(voicing.waves, 'waves');

  if (voicing.bendMs < 0 || voicing.bendMs > AUDIO_INTERVAL_MS) {
    throw new RangeError('The entry bend must fit in one audio tick');
  }

  if (voicing.portamentoMs !== undefined) {
    validateNumber(voicing.portamentoMs, 'portamentoMs');

    if (voicing.portamentoMs < 0 || voicing.portamentoMs > AUDIO_INTERVAL_MS) {
      throw new RangeError('portamentoMs must fit in one audio tick');
    }
  }

  if (voicing.waves.length !== parts) {
    throw new RangeError('Each part needs one waveform');
  }

  if (voicing.gainDb !== undefined) {
    validateNumber(voicing.gainDb, 'gainDb');

    if (Math.abs(voicing.gainDb) > MAX_GAIN_DB) {
      throw new RangeError('gainDb must stay within 12 decibels of the music');
    }
  }

  validateMixing(voicing);

  if (voicing.sustainMs !== undefined) {
    validateInteger(voicing.sustainMs, 'sustainMs');
  }

  if (voicing.decayMs !== undefined) {
    validateArray(voicing.decayMs, 'decayMs');

    if (voicing.decayMs.length !== parts) {
      throw new RangeError('Each part needs one decay time');
    }

    for (const decayMs of voicing.decayMs) {
      validateInteger(decayMs, 'decayMs');
    }
  }

  for (const wave of voicing.waves) {
    if (!['sine', 'triangle', 'sawtooth', 'square'].includes(wave)) {
      throw new RangeError(`Unknown waveform ${wave}`);
    }
  }
}

const MAX_ARRAY_LENGTH = 0xffff_ffff;

/** A burst needs a positive duration and an ordered range of positive pulse lengths. */
export function validateNoise(noise: NoiseBurst): void {
  validateObject(noise, 'noise');

  const { milliseconds, pulses, shortestPulseMilliseconds, longestPulseMilliseconds } = noise;

  validateNumber(milliseconds, 'milliseconds');
  validateInteger(pulses, 'pulses', 1, MAX_ARRAY_LENGTH);
  validateNumber(shortestPulseMilliseconds, 'shortestPulseMilliseconds');
  validateNumber(longestPulseMilliseconds, 'longestPulseMilliseconds');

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
