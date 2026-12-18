/**
 * A track has one or two voices. Each voice yields notes written with its composer.
 * The game gives tracks to `synthesizer(output)`. The page uses `browserAudioSink()`
 * and tests can supply their own output.
 */

import { stepsFor } from './time.js';

/** The twelve notes of an octave. */
export type Pitch =
  'C' | 'CSharp' | 'D' | 'DSharp' | 'E' | 'F' | 'FSharp' | 'G' | 'GSharp' | 'A' | 'ASharp' | 'B';

/** From the lowest up. From 8 on a pitch is too high for the range and folds back into it, lower. */
export type Octave = 0 | 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9 | 10 | 11 | 12 | 13 | 14 | 15;

/** Notes are written as D2, C#4, etc. */
export type Note = `${Pitch | 'C#' | 'D#' | 'F#' | 'G#' | 'A#'}${Octave}`;

/** One swing of the pitch. The wave keeps its phase between notes. */
export interface Vibrato {
  /** Pitch units per step. */
  readonly depth: number;
  /** Time for a full oscillation. */
  readonly periodMs: number;
  /** Only publish pitch changes at the middle and end of each half cycle. */
  readonly stepped?: boolean;
  readonly begins?: 'rising' | 'falling';
  /** How strongly the pitch returns to the note between swings, in octave-zero pitch units. */
  readonly pull?: number;
}

export interface NoteOptions {
  /** Fine tuning relative to the measured note. One semitone is 100 cents. */
  readonly cents?: number;
  readonly vibrato?: Vibrato;
  /** Sound through the final step instead of releasing the note. */
  readonly legato?: boolean;
}

export interface GlideOptions extends NoteOptions {
  /** Arrive early and stay on the note for the remainder of the duration. */
  readonly overMs?: number;
  /** Signed crossings of the pitch range, for the high, folding sweeps. */
  readonly wraps?: number;
}

/** One instruction in the synthesizer's 36-step clock. */
export interface Beat {
  readonly sounds: { readonly pitch: Pitch; readonly octave: number } | 'rest' | 'hold';
  readonly steps: number;
  readonly tied: boolean;
  readonly cents: number;
  readonly settle?: Exclude<Beat['sounds'], string>;
  readonly glide?: { readonly steps: number; readonly wraps: number };
  readonly slide: number | undefined;
  readonly vibrato:
    (Omit<Vibrato, 'periodMs' | 'pull'> & { readonly halfCycleSteps: number }) | undefined;
}

/** Yield each instruction in sequence. Its options only apply to that instruction. */
export interface Composer {
  readonly play: (note: Note, milliseconds: number, options?: NoteOptions) => Beat;
  /** Glide from the current pitch to the named endpoint during this instruction. */
  readonly glideTo: (note: Note, milliseconds: number, options?: GlideOptions) => Beat;
  /** Continue a note or silence. The optional target settles the pitch without a new attack. */
  readonly hold: (milliseconds: number, options?: NoteOptions & { on?: Note }) => Beat;
  readonly rest: (milliseconds: number) => Beat;
}

/** One part of a track: called each time the track starts. A voice that loops never returns. */
export type Voice = (composer: Composer) => Iterable<Beat>;

/** What music says of itself besides its notes; an effect needs neither. */
interface MusicOptions {
  /** Start this far into the music. */
  readonly entersAfterMs?: number;
  /** Silence before the music starts or resumes. */
  readonly pauseMs?: number;
}

/** A sound has this many voices at most. */
const MOST_VOICES = 2;

/**
 * A sound: an effect, which plays once and ends with the last of its voices, or music, which plays while no
 * effect does and goes on from where one stopped it.
 *
 * It is one voice, or two that play at the same time. The output sounds one tone at a time, so two voices take
 * turns when both have something new, the second one first.
 * Nothing is left of the sound before it, so an effect always sounds the same.
 */
export interface Track {
  readonly voices: readonly [Voice] | readonly [Voice, Voice];
  readonly entersAfterSteps: number;
  readonly pauseSteps: number;
}

export function track(
  voices: Track['voices'],
  { entersAfterMs = 0, pauseMs = 0 }: MusicOptions = {},
): Track {
  if (voices.length < 1 || voices.length > MOST_VOICES) {
    throw new RangeError(`A sound has one voice or two, and this one has ${String(voices.length)}`);
  }

  return {
    voices,
    entersAfterSteps: entersAfterMs === 0 ? 0 : stepsFor(entersAfterMs),
    pauseSteps: pauseMs === 0 ? 0 : stepsFor(pauseMs),
  };
}

/** A burst of noise: irregular pulses, stretched together to its length. */
export interface Noise {
  readonly milliseconds: number;
  readonly pulses: number;
  /** The shortest and the longest a pulse can be, before they are stretched. */
  readonly shortestPulseMilliseconds: number;
  readonly longestPulseMilliseconds: number;
}

/** Where the sound goes: one tone, or a burst of noise, or silence. */
export interface AudioSink {
  /** Prepare the sink for playback. */
  activate(): Promise<void>;
  /** Release playback resources. The sink can be activated again. */
  close(): Promise<void>;
  /** Sounds this tone from now on; asked again at the same frequency, it is the same note going on. */
  playTone(frequencyHz: number): void;
  /** Sounds `noise` over the tone, which comes back after it. */
  playNoise(noise: Noise): void;
  silence(): void;
}

/** An output that makes no sound, for a synthesizer nobody listens to. */
export const NO_OUTPUT: AudioSink = {
  activate: () => Promise.resolve(),
  close: () => Promise.resolve(),
  playTone: () => undefined,
  playNoise: () => undefined,
  silence: () => undefined,
};

/** What a game asks of the sound system. */
export interface SoundSystem {
  /** Everything is heard, or nothing is and every sound stands still. */
  readonly soundEnabled: boolean;
  /** The music is heard, or stands still; effects play either way. */
  readonly musicEnabled: boolean;
  /** The effect playing, or the music when none is; nothing before either was asked for. */
  readonly playing: Track | undefined;
  /** Why the effect that plays was asked for, in the words of who did; nothing while none plays. */
  readonly reason: string | undefined;
  /** Puts music behind the effects, from its beginning. It is heard from `playMusic` on. */
  enqueue(music: Track): void;
  /** Goes to the music, and ends the effect that plays. One that has not begun leaves the music as it was. */
  playMusic(): void;
  /**
   * Plays an effect from its beginning, over the music or an effect of a lower priority. One of the same
   * or a higher priority plays on, and this one is not heard. The reason is for whoever looks into what plays.
   */
  play(effect: Track, priority: number, reason: string): void;
  /** Ends this effect, if it is the one playing. */
  stop(effect: Track): void;
  /** Sounds a burst of noise at once, whatever plays. */
  playNoise(noise: Noise): void;
  toggleSound(): void;
  toggleMusic(): void;
  /** Silence until the next tick. */
  silence(): void;
  /** The next moment of the sound: two steps of what plays, then what is new of it to the output. */
  tick(): void;
}
