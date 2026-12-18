/**
 * A track has one or two voices. Each voice yields notes written with its composer.
 * The game gives tracks to `synthesizer(output)`. The page uses `browserAudioSink()`
 * and tests can supply their own output.
 */

/** The twelve notes of an octave. */
export type Pitch =
  'C' | 'CSharp' | 'D' | 'DSharp' | 'E' | 'F' | 'FSharp' | 'G' | 'GSharp' | 'A' | 'ASharp' | 'B';

/** From the lowest up. From 8 on a pitch is too high for the range and folds back into it, lower. */
export type Octave = 0 | 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9 | 10 | 11 | 12 | 13 | 14 | 15;

/** A pitch that swings around the note. */
export interface Vibrato {
  /** How far the pitch moves each step, in pitch units. */
  readonly depth: number;
  /** Steps before it turns round. */
  readonly halfCycleSteps: number;
  /** Heard only in the middle and at the end of each half cycle, so the pitch jumps. */
  readonly stepped?: boolean;
  /** The half cycle the first swing of a voice begins with; without it the swing begins halfway up. */
  readonly begins?: 'rising' | 'falling';
}

/** What a voice does next, for so many steps. The composer makes it and the voice yields it. */
export interface Beat {
  /** A note to strike, a `rest`, or a `hold` of what went before. */
  readonly sounds: { readonly pitch: Pitch; readonly octave: number } | 'rest' | 'hold';
  readonly steps: number;
  readonly tied: boolean;
  readonly slide: number | undefined;
  readonly vibrato: Vibrato | undefined;
}

export interface BeatOptions {
  /** It sounds through its last step, and the next note slides on from its pitch. */
  readonly tied?: boolean;
}

type WriteBeat = (steps: number, options?: BeatOptions) => Beat;

/** A method for every note: `composer.G4(48)` is G in octave 4 for 48 steps, `composer.CSharp5(8)` C sharp in octave 5. */
type Notes = Readonly<Record<`${Pitch}${Octave}`, WriteBeat>>;

/**
 * What a voice writes its notes with. A note takes time, so it is yielded; `slide`, `vibrato` and `plain`
 * take none: they say how the notes after them are played. A step is half a tick of the system. A note falls
 * silent on its last step, unless it is tied, or lasts one step only.
 */
export interface Composer extends Notes {
  /** Keeps what sounds going: a tied note, with its slide and vibrato, or the silence after one that has ended. */
  readonly hold: WriteBeat;
  /** Silence. Tied, the next note slides up from the bottom of the range. */
  readonly rest: WriteBeat;
  /** From here on the pitch slides to a note after a tied one, by so many pitch units a step, doubled each octave up. */
  slide(speed: number): void;
  /** From here on the pitch swings around the notes. */
  vibrato(vibrato: Vibrato): void;
  /** From here on the notes are played as they are written: no slide and no vibrato. */
  plain(): void;
}

/** One part of a track: called each time the track starts. A voice that loops never returns. */
export type Voice = (composer: Composer) => Iterable<Beat>;

/** What music says of itself besides its notes; an effect needs neither. */
interface MusicOptions {
  /** Steps of it that are over when it is first heard. */
  readonly entersAfterSteps?: number;
  /** Steps of silence before it is first heard, and after an effect. */
  readonly pauseSteps?: number;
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
  { entersAfterSteps = 0, pauseSteps = 0 }: MusicOptions = {},
): Track {
  if (voices.length < 1 || voices.length > MOST_VOICES) {
    throw new RangeError(`A sound has one voice or two, and this one has ${String(voices.length)}`);
  }

  return { voices, entersAfterSteps, pauseSteps };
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
