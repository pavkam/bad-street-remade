/**
 * A track has one or more parts. Each part yields its own instructions.
 * The game gives tracks to `synthesizer(output)`. The page uses `browserAudioSink()`
 * and tests can supply their own output.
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

/** Where the theme starts and how long it waits before playing. */
interface MusicOptions {
  /** Start this far into the music. */
  readonly entersAfterMs?: number;
  /** Silence before the music starts or resumes. */
  readonly pauseMs?: number;
}

/** Parts play together. The track ends when the last part finishes. */
export interface Track {
  /** Independent sequences in the order the mixer receives them. */
  readonly parts: readonly Part[];
  /** Steps to advance silently when queuing this track as music. */
  readonly entersAfterSteps: number;
  /** Steps to wait before music starts or resumes. */
  readonly pauseSteps: number;
  /** Start one independent channel per part. Each call starts from the beginning. */
  channels(): readonly Channel[];
}

/** Combine one or more simultaneous parts and set optional timing for use as music. */
export function track(parts: Track['parts'], options: MusicOptions = {}): Track {
  validateParts(parts);
  validateObject(options, 'Music options');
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
}

/** Output for simultaneous tones, a burst of noise or silence. */
export interface AudioSink {
  /** Prepare the sink for playback. */
  activate(): Promise<void>;
  /** Release playback resources. The sink can be activated again. */
  close(): Promise<void>;
  /** Replace the current mix. Each part keeps its own state. Zero means that part is silent. */
  playTones(frequenciesHz: readonly number[]): void;
  /** Mute the tones for the duration of the noise burst. */
  playNoise(noise: NoiseBurst): void;
  /** Mute the tones. Any noise already playing runs to its end. */
  silence(): void;
}

/** A silent sink for running the synthesizer without audio hardware. */
export const NO_OUTPUT: AudioSink = {
  activate: () => Promise.resolve(),
  close: () => Promise.resolve(),
  playTones: validateFrequencies,
  playNoise: validateNoise,
  silence: () => undefined,
};

/** Controls for music, prioritized effects and impact noise. */
export interface SoundSystem {
  /** Whether the synthesizer advances music and effects on each tick. */
  readonly soundEnabled: boolean;
  /** Whether the music advances between effects. */
  readonly musicEnabled: boolean;
  /** The selected effect or music, if any. */
  readonly playing: Track | undefined;
  /** The caller's reason for requesting the selected effect. */
  readonly reason: string | undefined;
  /** Prepare the music at its entry point for the next call to `playMusic`. */
  enqueue(music: Track): void;
  /** Select the music. Cancelling an effect before it starts preserves the music's position. */
  playMusic(): void;
  /** Start an effect if its finite priority exceeds the current one. Provide a non-empty reason. */
  play(effect: Track, priority: number, reason: string): void;
  /** Stop this effect if it is currently selected. */
  stop(effect: Track): void;
  /** Send a burst of noise to the sink immediately. */
  playNoise(noise: NoiseBurst): void;
  /** Freeze or resume both music and effects. */
  toggleSound(): void;
  /** Pause or resume music while allowing effects to play. */
  toggleMusic(): void;
  /** Mute the tones until the next playback tick. */
  silence(): void;
  /** Advance playback by two musical steps and send the resulting mix to the sink. */
  tick(): void;
}
