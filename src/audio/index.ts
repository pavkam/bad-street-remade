/**
 * The music is a track of one or more parts, each yielding its own instructions. The effects are cues:
 * recordings, each with its place in the mix. The game gives both to `synthesizer(output)`. The page uses
 * `browserAudioSink()` and tests can supply their own output.
 */

import { channel, type Channel } from './channel.js';
import { stepsFor } from './time.js';
import { validateObject } from '../utils.js';
import { validateFrequencies, validateNoise, validateParts } from './validation.js';

/** Instructions for writing a part. Durations are in milliseconds. */
export { glideTo, hold, play, rest } from './instruction.js';

/** The twelve notes of an octave. */
export type Pitch =
  'C' | 'CSharp' | 'D' | 'DSharp' | 'E' | 'F' | 'FSharp' | 'G' | 'GSharp' | 'A' | 'ASharp' | 'B';

/** Octave number. Pitches from octave 8 upward wrap around the synthesizer's range. */
export type Octave = 0 | 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9 | 10 | 11 | 12 | 13 | 14 | 15;

/** Pitch and octave together, for example `D2`, `C#4` or `CSharp4`. */
export type Note = `${Pitch | 'C#' | 'D#' | 'F#' | 'G#' | 'A#'}${Octave}`;

/** Vibrato settings for one instruction. The channel keeps the phase between notes. */
export interface VibratoOptions {
  /** Whole pitch units per step, from zero to 65535. */
  readonly depth: number;
  /** Duration of a full oscillation in milliseconds. Must be positive. */
  readonly periodMs: number;
  /** Only publish pitch changes at the middle and end of each half cycle. */
  readonly stepped?: boolean;
  /** Initial direction. Specifying it starts a full half cycle in that direction. */
  readonly begins?: 'rising' | 'falling';
  /** Pull toward the note between swings, in whole, non-negative octave-zero pitch units. */
  readonly pull?: number;
}

/** Tuning, modulation and release settings for a single instruction. */
export interface NoteOptions {
  /** Fine tuning relative to the measured note. One semitone is 100 cents. */
  readonly cents?: number;
  /** Apply a repeating pitch variation during this instruction. */
  readonly vibrato?: VibratoOptions;
  /** Sound through the final step instead of releasing the note. */
  readonly legato?: boolean;
}

/** Control when a glide reaches its target and how it crosses the pitch range. */
export interface GlideOptions extends NoteOptions {
  /** Arrive early and stay on the note for the remainder of the duration. */
  readonly overMs?: number;
  /** Signed crossings of the pitch range, for the high, folding sweeps. */
  readonly wraps?: number;
}

/** A note, rest or hold with its duration converted to musical steps. */
export interface Instruction {
  /** The note to strike, a silence, or a continuation of the previous sound. */
  readonly sounds: { readonly pitch: Pitch; readonly octave: number } | 'rest' | 'hold';
  /** Duration in steps, including the release. */
  readonly steps: number;
  /** Keep the note sounding through the last step. */
  readonly tied: boolean;
  /** Fine tuning of the target relative to the written note. */
  readonly cents: number;
  /** Optional target for a hold that changes pitch without a new attack. */
  readonly settle?: Exclude<Instruction['sounds'], string>;
  /** Travel time in steps and signed number of crossings of the pitch range. */
  readonly glide?: { readonly steps: number; readonly wraps: number };
  /** Pull toward the target per step, in octave-zero pitch units. */
  readonly slide: number | undefined;
  /** Vibrato with its half period measured in musical steps. */
  readonly vibrato:
    (Omit<VibratoOptions, 'periodMs' | 'pull'> & { readonly halfCycleSteps: number }) | undefined;
}

/** One musical part. Each call starts a fresh sequence of instructions. */
export type Part = () => Iterable<Instruction>;

/** Where a cue sits in the mix. The music is priority 0. */
export interface Mixing {
  /** While it sounds, the cue turns down the music and every cue of a lower priority. */
  readonly priority: number;
  /** By how many decibels it turns them down. */
  readonly duckDb: number;
}

/** A sound effect: a recording and its place in the mix. */
export interface Cue extends Mixing {
  /** The name of its recording. */
  readonly name: string;
  /** Repeat the recording until the cue is stopped, or no longer asked for. */
  readonly loop?: boolean;
  /** Works out the samples of a cue that has no recording, at `RECORDING_RATE`, once. */
  readonly samples?: () => Float32Array<ArrayBuffer>;
}

/** How a pitched score is performed: its instruments, in part order. */
export interface Voicing {
  readonly waves: readonly Exclude<OscillatorType, 'custom'>[];
  /** Smooth later pitch changes within a sounding part over this many milliseconds. */
  readonly portamentoMs?: number;
  /** Level of the whole cue against the others, in decibels. Omitted means zero. */
  readonly gainDb?: number;
  /** Full-volume time before the decaying parts start to fade. */
  readonly sustainMs?: number;
  /** Time for each sounding part to fade to silence. Zero or omitted sustains the part. */
  readonly decayMs?: readonly number[];
}

interface TrackOptions {
  /** Start this far into the music. */
  readonly entersAfterMs?: number;
  /** Silence before the first entrance of the music. */
  readonly pauseMs?: number;
}

/** Parts play together. The track ends when the last part finishes. */
export interface Track {
  /** Independent sequences in the order the mixer receives them. */
  readonly parts: readonly Part[];
  /** Steps to advance silently when queuing this track as music. */
  readonly entersAfterSteps: number;
  /** Steps to wait before music first starts. */
  readonly pauseSteps: number;
  /** Start one independent channel per part. Each call starts from the beginning. */
  channels(): readonly Channel[];
}

/** Combine one or more simultaneous parts and set optional timing for use as music. */
export function track(parts: Track['parts'], options: TrackOptions = {}): Track {
  validateParts(parts);
  validateObject(options, 'options');

  const { entersAfterMs = 0, pauseMs = 0 } = options;

  return {
    parts,
    channels: () => parts.map(channel),
    entersAfterSteps: entersAfterMs === 0 ? 0 : stepsFor(entersAfterMs),
    pauseSteps: pauseMs === 0 ? 0 : stepsFor(pauseMs),
  };
}

/** A burst of irregular pulses stretched to fit a fixed duration. */
export interface NoiseBurst {
  /** Total duration of the burst. */
  readonly milliseconds: number;
  /** Positive integer number of pulses to generate. */
  readonly pulses: number;
  /** Minimum pulse duration before stretching. */
  readonly shortestPulseMilliseconds: number;
  /** Maximum pulse duration before stretching. */
  readonly longestPulseMilliseconds: number;
  /** What is heard of it. */
  readonly cue: Cue;
}

/** When a tick of the music belongs, in milliseconds of the clock that drives it. */
export interface Beat {
  /** The time at which the score has it. */
  readonly due: number;
  /** The time now, a little later: the page wakes when it can. */
  readonly now: number;
}

/** Output for the tones of the music and the recordings of the effects. */
export interface AudioSink {
  /** Prepare the sink for playback. */
  activate(): Promise<void>;
  /** Release playback resources. The sink can be activated again. */
  close(): Promise<void>;
  /**
   * Replace the mix of the music. Each part keeps its own slot. Zero means that part is silent. A part
   * that has struck a new note since the last mix is marked in `attacks`. With a `beat` the mix changes
   * a fixed moment after it was due, however late the call comes. Without one it changes now.
   */
  playTones(frequenciesHz: readonly number[], attacks?: readonly boolean[], beat?: Beat): void;
  /** Sound the hit of a shaking screen over everything else. */
  playNoise(noise: NoiseBurst): void;
  /** Mute the music now, or for a rest on its `beat`. The effects play on. */
  silence(beat?: Beat): void;
  /** Sound a cue now, beside any earlier strike of it still ringing. A loop has one voice. */
  play?(cue: Cue): void;
  /** Fade every strike of a cue out early. */
  stop?(cue: Cue): void;
  /** Fade every cue out. */
  stopAll?(): void;
}

/** A silent sink for running the synthesizer without audio hardware. */
export const NO_OUTPUT: AudioSink = {
  activate: () => Promise.resolve(),
  close: () => Promise.resolve(),
  playTones: (frequenciesHz) => {
    validateFrequencies(frequenciesHz);
  },
  playNoise: validateNoise,
  silence: () => undefined,
};
