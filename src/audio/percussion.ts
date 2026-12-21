import { ok, validateArray, validateNumber, validateObject } from '../utils.js';
import type { Mixing } from './index.js';
import { validateMixing } from './validation.js';

/** One ingredient of a percussive sound: a gliding oscillator or filtered noise under its own envelope. */
export interface Layer {
  readonly wave: 'sine' | 'triangle' | 'sawtooth' | 'square' | 'noise';
  /** Loudness against full scale. */
  readonly level: number;
  /** Time to fall to silence after the attack and the hold. */
  readonly decayMs: number;
  /** Silence before the layer starts. */
  readonly delayMs?: number;
  /** Rise to full level. Never shorter than half a millisecond, so no layer clicks. */
  readonly attackMs?: number;
  /** Time at full level between the attack and the decay. */
  readonly holdMs?: number;
  /** Shape of the fall: 1 is a straight line, higher values drop fast and ring out. */
  readonly curve?: number;
  /** Pitch of an oscillator at its start. Noise takes none. */
  readonly hz?: number;
  /** Pitch it glides to. */
  readonly toHz?: number;
  /** Length of the glide. Omitted means the whole layer. */
  readonly sweepMs?: number;
  /** Soft saturation: how hard the layer is pushed into its ceiling. */
  readonly drive?: number;
  /** A filter over the layer, whose pitch can sweep along with the layer. */
  readonly filter?: {
    readonly type: 'lowpass' | 'highpass' | 'bandpass';
    readonly hz: number;
    readonly toHz?: number;
    readonly q?: number;
  };
}

/**
 * A percussive sound: layers that start together. Rendering it is pure arithmetic with its own
 * noise, so a sound is the same, sample for sample, every time it plays.
 */
export interface Patch extends Partial<Mixing> {
  readonly layers: readonly Layer[];
  /** Repeat the rendered sound until it is stopped. */
  readonly loop?: boolean;
  /** Level of the whole sound against the others, in decibels. */
  readonly gainDb?: number;
}

const SHORTEST_ATTACK_MS = 0.5;
const DEFAULT_CURVE = 3;
/** The filter's coefficients are recomputed this often, in samples. */
const FILTER_BLOCK = 32;
const DECIBELS_PER_TEN_FOLD = 20;
const MAX_GAIN_DB = 12;
const MAX_LAYER_MS = 4000;
const WAVES = ['sine', 'triangle', 'sawtooth', 'square', 'noise'];
const FILTERS = ['lowpass', 'highpass', 'bandpass'];
const LAYER_FIELDS = [
  'wave',
  'level',
  'decayMs',
  'delayMs',
  'attackMs',
  'holdMs',
  'curve',
  'hz',
  'toHz',
  'sweepMs',
  'drive',
  'filter',
];
const NUMBER_FIELDS = ['level', 'decayMs', 'delayMs', 'attackMs', 'holdMs', 'curve', 'sweepMs'];

function layerMs(layer: Layer): number {
  const { delayMs = 0, attackMs = 0, holdMs = 0, decayMs } = layer;

  return delayMs + Math.max(attackMs, SHORTEST_ATTACK_MS) + holdMs + decayMs;
}

/** How long a patch sounds, or one round of a looping one, in milliseconds. */
export function patchMs(patch: Patch): number {
  return Math.max(...patch.layers.map(layerMs));
}

function checkFields(value: object, allowed: readonly string[]): void {
  validateObject(value, 'patch');

  for (const field of Object.keys(value)) {
    if (!allowed.includes(field)) {
      throw new TypeError(`Unexpected patch field ${field}`);
    }
  }
}

function validatePitch(hz: unknown, name: string): void {
  validateNumber(hz as number, name);

  if ((hz as number) <= 0) {
    throw new RangeError(`${name} must be positive`);
  }
}

function validateLayer(layer: Layer): void {
  checkFields(layer, LAYER_FIELDS);

  if (!WAVES.includes(layer.wave)) {
    throw new RangeError(`Unknown wave ${layer.wave}`);
  }

  const fields = layer as unknown as Readonly<Record<string, unknown>>;

  for (const name of NUMBER_FIELDS) {
    if (fields[name] !== undefined || name === 'level' || name === 'decayMs') {
      validateNumber(fields[name] as number, name);

      if ((fields[name] as number) < 0) {
        throw new RangeError(`${name} cannot be negative`);
      }
    }
  }

  if (layer.decayMs <= 0 || layerMs(layer) > MAX_LAYER_MS) {
    throw new RangeError('A layer needs a decay and must be short');
  }

  if (layer.wave !== 'noise') {
    validatePitch(layer.hz, 'hz');
  }

  if (layer.toHz !== undefined) {
    validatePitch(layer.toHz, 'toHz');
  }

  if (layer.drive !== undefined) {
    validatePitch(layer.drive, 'drive');
  }

  if (layer.filter !== undefined) {
    checkFields(layer.filter, ['type', 'hz', 'toHz', 'q']);

    if (!FILTERS.includes(layer.filter.type)) {
      throw new RangeError(`Unknown filter ${layer.filter.type}`);
    }

    validatePitch(layer.filter.hz, 'filter.hz');
    validatePitch(layer.filter.toHz ?? layer.filter.hz, 'filter.toHz');
    validatePitch(layer.filter.q ?? Math.SQRT1_2, 'filter.q');
  }
}

/** Check a patch read from data before a fight needs it. */
export function validatePatch(patch: Patch): void {
  checkFields(patch, ['layers', 'loop', 'gainDb', 'priority', 'duckDb']);
  validateArray(patch.layers, 'layers');

  if (!patch.layers.length) {
    throw new RangeError('A patch needs a layer');
  }

  patch.layers.forEach(validateLayer);

  validateMixing(patch);

  const { gainDb = 0 } = patch;

  validateNumber(gainDb, 'gainDb');

  if (Math.abs(gainDb) > MAX_GAIN_DB) {
    throw new RangeError('gainDb must stay within 12 decibels');
  }
}

/* eslint-disable @typescript-eslint/no-magic-numbers -- the constants of standard DSP formulas */

/** A small seeded generator (mulberry32): the noise of a sound never touches the game's chance. */
function noise(seed: number): () => number {
  let state = seed >>> 0;

  return () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let value = Math.imul(state ^ (state >>> 15), state | 1);

    value ^= value + Math.imul(value ^ (value >>> 7), value | 61);

    return (((value ^ (value >>> 14)) >>> 0) / 4294967296) * 2 - 1;
  };
}

function oscillate(wave: Layer['wave'], phase: number): number {
  const turn = phase - Math.floor(phase);

  if (wave === 'sine') {
    return Math.sin(2 * Math.PI * turn);
  }

  if (wave === 'triangle') {
    return 1 - 4 * Math.abs(((turn + 0.25) % 1) - 0.5);
  }

  if (wave === 'sawtooth') {
    return 2 * ((turn + 0.5) % 1) - 1;
  }

  return turn < 0.5 ? 1 : -1;
}

/** A second-order filter (the RBJ cookbook forms) whose pitch can move while it runs. */
function biquad(
  type: NonNullable<Layer['filter']>['type'],
  q: number,
  sampleRate: number,
): { tune(hz: number): void; run(input: number): number } {
  let b0 = 0;
  let b1 = 0;
  let b2 = 0;
  let a1 = 0;
  let a2 = 0;
  let x1 = 0;
  let x2 = 0;
  let y1 = 0;
  let y2 = 0;

  return {
    tune(hz): void {
      const w = (2 * Math.PI * Math.min(hz, sampleRate * 0.45)) / sampleRate;
      const cos = Math.cos(w);
      const alpha = Math.sin(w) / (2 * q);
      const a0 = 1 + alpha;

      if (type === 'bandpass') {
        [b0, b1, b2] = [alpha / a0, 0, -alpha / a0];
      } else {
        const edge = type === 'lowpass' ? 1 - cos : 1 + cos;

        [b0, b1, b2] = [edge / 2 / a0, ((type === 'lowpass' ? 1 : -1) * edge) / a0, edge / 2 / a0];
      }

      a1 = (-2 * cos) / a0;
      a2 = (1 - alpha) / a0;
    },
    run(input): number {
      const output = b0 * input + b1 * x1 + b2 * x2 - a1 * y1 - a2 * y2;

      x2 = x1;
      x1 = input;
      y2 = y1;
      y1 = output;

      return output;
    },
  };
}

/** The level of a layer at a time after its start: straight up, held, then down to exactly zero. */
function envelope(layer: Layer, ms: number): number {
  const attack = Math.max(layer.attackMs ?? 0, SHORTEST_ATTACK_MS);
  const fall = ms - attack - (layer.holdMs ?? 0);

  if (ms < attack) {
    return ms / attack;
  }

  return fall <= 0 ? 1 : Math.max(0, 1 - fall / layer.decayMs) ** (layer.curve ?? DEFAULT_CURVE);
}

/** A glide by equal ratios, so it sounds even across octaves. */
function glide(from: number, to: number, part: number): number {
  return from * (to / from) ** Math.min(1, Math.max(0, part));
}

function addLayer(out: Float32Array, layer: Layer, index: number, sampleRate: number): void {
  const { delayMs = 0, drive, filter, hz = 1, toHz = hz } = layer;
  const lengthMs = layerMs(layer) - delayMs;
  const sweepMs = layer.sweepMs ?? lengthMs;
  const start = Math.round((delayMs * sampleRate) / 1000);
  const length = Math.round((lengthMs * sampleRate) / 1000);
  const random = noise(index + 1);
  const shaper = filter && biquad(filter.type, filter.q ?? Math.SQRT1_2, sampleRate);
  let phase = 0;

  for (let sample = 0; sample < length && start + sample < out.length; sample++) {
    const ms = (sample * 1000) / sampleRate;

    if (shaper && sample % FILTER_BLOCK === 0) {
      shaper.tune(glide(filter.hz, filter.toHz ?? filter.hz, ms / lengthMs));
    }

    let value = layer.wave === 'noise' ? random() : oscillate(layer.wave, phase);

    phase += glide(hz, toHz, ms / sweepMs) / sampleRate;
    value = shaper ? shaper.run(value) : value;
    value = drive === undefined ? value : Math.tanh(value * drive) / Math.tanh(drive);
    const at = start + sample;

    out[at] = (out[at] ?? 0) + value * layer.level * envelope(layer, ms);
  }
}

/** Above this level a patch's layers, added together, are bent toward the ceiling. */
const SOFT_KNEE = 0.7;
/** No sample reaches full scale: a flat top is what a hard clip sounds like. */
const CEILING = 0.98;

/** Exactly linear up to the knee, then bending smoothly toward the ceiling without a corner. */
function soften(value: number): number {
  const over = Math.abs(value) - SOFT_KNEE;

  if (over <= 0) {
    return value;
  }

  const room = CEILING - SOFT_KNEE;

  return Math.sign(value) * (SOFT_KNEE + room * Math.tanh(over / room));
}

/** Render a patch to samples short of full scale. */
export function renderPatch(patch: Patch, sampleRate: number): Float32Array<ArrayBuffer> {
  validatePatch(patch);
  ok(sampleRate > 0, 'Sound needs a sample rate');

  const out = new Float32Array(Math.ceil((patchMs(patch) * sampleRate) / 1000));
  const gain = 10 ** ((patch.gainDb ?? 0) / DECIBELS_PER_TEN_FOLD);

  patch.layers.forEach((layer, index) => {
    addLayer(out, layer, index, sampleRate);
  });

  for (let sample = 0; sample < out.length; sample++) {
    out[sample] = soften((out[sample] ?? 0) * gain);
  }

  return out;
}
