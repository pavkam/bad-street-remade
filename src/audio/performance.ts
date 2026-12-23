import { ok } from '../utils.js';
import type { Track, Voicing } from './index.js';
import { mixer } from './mixer.js';
import { CENTS_PER_OCTAVE, HERTZ_PER_UNIT } from './pitch.js';
import { AUDIO_INTERVAL_MS, STEPS_PER_TICK } from './time.js';
import { validateFrequencies, validateVoicing } from './validation.js';

/**
 * Performs a pitched score once, from its first note to its last, into the samples of a recording.
 * It is pure arithmetic: the same score gives the same samples. The game plays recordings made with
 * it beforehand (tools/audio/bake.mjs), so nothing here is part of the shipped page.
 */

/** The tones of a score between two ticks, in hertz, with zero for a part that is silent. */
export type Tones = readonly number[];

/** A score that is still sounding after this long, in milliseconds, repeats for ever. */
const LONGEST_MS = 60000;

/** Walk the parts of a score tick by tick, dropping notes that have faded out, until the last one ends. */
export function tonesOf(track: Track, { decayMs, sustainMs = 0 }: Voicing): Tones[] {
  const channels = track.channels();
  const pitches = mixer();
  const soundingMs: number[] = channels.map(() => 0);
  const ticks: Tones[] = [];

  // The first step of a tick sounds. A part's opening step has no earlier one to share its tick with.
  for (let steps = 1; ticks.length * AUDIO_INTERVAL_MS < LONGEST_MS; steps = STEPS_PER_TICK) {
    for (let step = 0; step < steps; step++) {
      channels.forEach((channel) => {
        channel.step();
      });
    }

    if (!channels.some(({ playing }) => playing)) {
      return ticks;
    }

    let fading = decayMs !== undefined;
    const tones = pitches.next(channels).map((pitch, index) => {
      const channel = channels[index];

      ok(channel, 'Each pitch comes from a part');

      if (!channel.playing) {
        return 0;
      }

      const decay = decayMs?.[index];

      if (!decay) {
        fading = false;

        return pitch;
      }

      const elapsed = soundingMs[index] ?? 0;

      soundingMs[index] = pitch ? elapsed + AUDIO_INTERVAL_MS : 0;

      // A rest can come before a fresh attack. A note let go is quiet already.
      if (!channel.heard.pitch || (pitch && elapsed + AUDIO_INTERVAL_MS < sustainMs + decay)) {
        fading = false;
      }

      return elapsed < sustainMs + decay ? pitch : 0;
    });

    ticks.push(tones.map((pitch) => pitch * HERTZ_PER_UNIT));

    if (fading) {
      return ticks;
    }
  }

  throw new RangeError('A recording needs a score that ends');
}

/* eslint-disable @typescript-eslint/no-magic-numbers -- the constants of standard waveforms and filters */

/** Partials are left out as they come near the top of what is heard, gradually, so none clicks in or out. */
const HIGHEST_PARTIAL_HERTZ = 20000;
const PARTIAL_FADE_HERTZ = 2000;
/** Partials that ring over the edges of a square or a sawtooth take it past its level: this brings it back. */
const EDGE_SCALE = 0.8482;

/** One sample of a wave built from its partials, so that it never folds back at high pitches. */
function waveAt(wave: Voicing['waves'][number], turn: number, hz: number): number {
  // A part that opens with a rest has no pitch yet, and a wave without one has no end of partials.
  if (hz === 0) {
    return 0;
  }

  const angle = 2 * Math.PI * turn;

  if (wave === 'sine') {
    return Math.sin(angle);
  }

  let sum = 0;

  for (
    let partial = 1;
    partial * hz < HIGHEST_PARTIAL_HERTZ;
    partial += wave === 'sawtooth' ? 1 : 2
  ) {
    const share = Math.min(1, (HIGHEST_PARTIAL_HERTZ - partial * hz) / PARTIAL_FADE_HERTZ);

    if (wave === 'square') {
      sum += (share * (4 / Math.PI) * EDGE_SCALE * Math.sin(partial * angle)) / partial;
    } else if (wave === 'triangle') {
      const sign = partial % 4 === 1 ? 1 : -1;

      sum += (share * sign * (8 / Math.PI ** 2) * Math.sin(partial * angle)) / partial ** 2;
    } else {
      const sign = partial % 2 === 1 ? 1 : -1;

      sum += (share * sign * (2 / Math.PI) * EDGE_SCALE * Math.sin(partial * angle)) / partial;
    }
  }

  return sum;
}

/** Second-order low-pass or high-pass filter with its resonance in decibels, as Web Audio has it. */
function filter(
  samples: Float32Array,
  type: 'lowpass' | 'highpass',
  hz: number,
  q: number,
  rate: number,
): void {
  const w = (2 * Math.PI * hz) / rate;
  const cos = Math.cos(w);
  const alpha = Math.sin(w) / (2 * 10 ** (q / 20));
  const edge = type === 'lowpass' ? 1 - cos : 1 + cos;
  const a0 = 1 + alpha;
  const b0 = edge / 2 / a0;
  const b1 = ((type === 'lowpass' ? 1 : -1) * edge) / a0;
  const a1 = (-2 * cos) / a0;
  const a2 = (1 - alpha) / a0;
  let [x1, x2, y1, y2] = [0, 0, 0, 0];

  for (const [index, x] of samples.entries()) {
    const y = b0 * x + b1 * x1 + b0 * x2 - a1 * y1 - a2 * y2;

    [x2, x1, y2, y1] = [x1, x, y1, y];
    samples[index] = y;
  }
}

/* eslint-enable @typescript-eslint/no-magic-numbers */

/** Rumble under the lowest note is taken off, and the harshest overtones of the square waves. */
const HIGH_PASS_HERTZ = 30;
const HIGH_PASS_Q = 1;
const LOW_PASS_HERTZ = 4500;
const LOW_PASS_Q = -1;
/** Every change of level is eased with this time constant, in seconds, so that it cannot click. */
const FADE_SECONDS = 0.0007;
/** A change of level has settled after this long, in seconds. A decay starts no earlier. */
const FADE_SETTLED_SECONDS = 0.0035;
/** Time constant that joins small steps of pitch inside a sounding note, in seconds. */
const PITCH_SMOOTH_SECONDS = 0.012;
/** A larger step than this is a separate note and stays sharp. */
const SMOOTH_MOST_CENTS = 400;
/** What rings on in the filters after the last note, in seconds. */
const TAIL_SECONDS = 0.06;
/** The level a chord of all parts reaches together in a recording. */
const CHORD_LEVEL = 0.4;
const DECIBELS_PER_TEN_FOLD = 20;

/** One part of the score as it sounds, sample by sample. */
function voice(
  ticks: readonly Tones[],
  part: number,
  voicing: Voicing,
  rate: number,
  out: Float32Array,
): void {
  const wave = voicing.waves[part] ?? 'square';
  const sustain = (voicing.sustainMs ?? 0) / 1000;
  const decay = (voicing.decayMs?.[part] ?? 0) / 1000;
  const portamento = (voicing.portamentoMs ?? 0) / 1000;
  const ease = 1 - Math.exp(-1 / (rate * FADE_SECONDS));
  const follow = 1 - Math.exp(-1 / (rate * PITCH_SMOOTH_SECONDS));
  const tickSeconds = AUDIO_INTERVAL_MS / 1000;
  let turn = 0;
  let hz = 0;
  let gain = 0;
  /** The pitch before the last change, and when the part last struck a note, in seconds. */
  let last = 0;
  let struckAt = 0;

  for (const [index, tones] of ticks.entries()) {
    const from = Math.round(index * tickSeconds * rate);
    const to = Math.round((index + 1) * tickSeconds * rate);
    const target = tones[part] ?? 0;
    const level = target ? 1 / tones.filter(Boolean).length : 0;
    const step = target && last ? Math.log2(target / last) : 0;
    const slides = last > 0 && portamento > 0;
    const eases = !slides && last > 0 && Math.abs(step) * CENTS_PER_OCTAVE <= SMOOTH_MOST_CENTS;

    if (target && !last) {
      struckAt = from / rate;
    }

    if (target && !slides && !eases) {
      hz = target;
    }

    for (let sample = from; sample < to; sample++) {
      const sounding = sample / rate - struckAt;

      if (target && slides) {
        hz = target * 2 ** (-step * Math.max(0, 1 - (sample - from) / rate / portamento));
      } else if (target) {
        hz += (target - hz) * follow;
      }

      const fading = decay > 0 && sounding > Math.max(FADE_SETTLED_SECONDS, sustain);

      if (fading && target) {
        gain = level * Math.max(0, 1 - (sounding - sustain) / decay);
      } else {
        gain += (level - gain) * ease;
      }

      out[sample] = (out[sample] ?? 0) + gain * waveAt(wave, turn, hz);
      turn = (turn + hz / rate) % 1;
    }

    last = target;
  }

  // The last note is let go as gently as every other change of level.
  for (let sample = Math.round(ticks.length * tickSeconds * rate); sample < out.length; sample++) {
    gain -= gain * ease;
    out[sample] = (out[sample] ?? 0) + gain * waveAt(wave, turn, hz);
    turn = (turn + hz / rate) % 1;
  }
}

/** Perform a finite score with these instruments. */
export function renderScore(
  track: Track,
  voicing: Voicing,
  rate: number,
): Float32Array<ArrayBuffer> {
  validateVoicing(voicing, track.parts.length);
  ok(rate > 0, 'Sound needs a sample rate');

  const ticks = tonesOf(track, voicing);
  const seconds = (ticks.length * AUDIO_INTERVAL_MS) / 1000 + TAIL_SECONDS;
  const out = new Float32Array(Math.ceil(seconds * rate));

  ticks.forEach((tones) => {
    validateFrequencies(tones);
  });
  track.parts.forEach((_, part) => {
    voice(ticks, part, voicing, rate, out);
  });
  filter(out, 'highpass', HIGH_PASS_HERTZ, HIGH_PASS_Q, rate);
  filter(out, 'lowpass', LOW_PASS_HERTZ, LOW_PASS_Q, rate);

  const volume = CHORD_LEVEL * 10 ** ((voicing.gainDb ?? 0) / DECIBELS_PER_TEN_FOLD);

  return out.map((value) => value * volume);
}
