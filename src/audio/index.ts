/**
 * The sound system, as everything outside it sees it. A game gives it sounds and it plays them on an
 * output; it knows nothing of the game. A sound is data and a script: each voice is a generator that yields
 * what to play next, as an actor's move yields its frames. `Synthesizer` (synthesizer.ts) plays the
 * scripts, `BrowserOutput` (browser-output.ts) is the output of the page; a test brings its own.
 */

/** The twelve notes of an octave. */
export type Pitch = 'C' | 'C#' | 'D' | 'D#' | 'E' | 'F' | 'F#' | 'G' | 'G#' | 'A' | 'A#' | 'B';

/** A pitch that swings around the note. */
export interface Vibrato {
  /** How far the pitch moves each step, in pitch units. */
  readonly depth: number;
  /** Steps before it turns round. */
  readonly halfCycleSteps: number;
  /** Heard only in the middle and at the end of each half cycle, so the pitch jumps. */
  readonly stepped?: boolean;
}

/** What a voice does to the notes it is given, until it is given another instrument. */
export interface Instrument {
  /** Octaves added to every note. */
  readonly transpose?: number;
  /** The pitch slides to each tied note by this many pitch units a step (doubled each octave up). */
  readonly glide?: number;
  readonly vibrato?: Vibrato;
}

/**
 * What a voice does next: sound a note, hold what it sounds (after a note that has ended: stay silent), or
 * change its instrument, which takes no time. A step is half a tick of the system. A note falls silent on
 * its last step, unless it is tied to the next, or lasts one step only.
 */
export type Beat =
  | {
      readonly kind: 'note';
      readonly pitch: Pitch;
      readonly octave: number;
      readonly steps: number;
      readonly tied: boolean;
    }
  | { readonly kind: 'hold'; readonly steps: number; readonly tied: boolean }
  | { readonly kind: 'instrument'; readonly instrument: Instrument };

/** One voice of a sound: called each time the sound starts. A voice that loops never returns. */
export type Voice = () => Iterable<Beat>;

/**
 * An effect: it plays once, over the track, and ends with the last of its voices.
 *
 * It has one to three voices. The output sounds one tone at a time, so the first and the third take turns;
 * the second is kept in time and is not heard. An effect that begins with a hold carries on from the
 * pitch the effect before it ended on.
 */
export interface Sound {
  /** What messages and tests call it. */
  readonly name: string;
  readonly voices: readonly Voice[];
}

/** Music: it plays while no effect does, and goes on from where an effect stopped it. */
export interface Track extends Sound {
  /** Steps of it that are over when it is first heard. */
  readonly entersAfterSteps: number;
  /** Steps of silence before it is first heard, and after an effect. */
  readonly pauseSteps: number;
  /**
   * The pause is used up when the track comes back, and grows again by a step for every this many it plays.
   * Only an effect called off before its first step finds it shorter: one that played makes it whole.
   */
  readonly pauseRegrowsEvery: number;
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
export interface SoundOutput {
  /** Sounds this tone from now on; asked again at the same frequency, it is the same note going on. */
  playTone(frequencyHz: number): void;
  /** Sounds `noise` over the tone, which comes back after it. */
  playNoise(noise: Noise): void;
  silence(): void;
}

/** What a game asks of the sound system. `S` is what the game's sounds are, when they say more than a `Sound`. */
export interface SoundSystem<S extends Sound = Sound> {
  /** Everything is heard, or nothing is and every sound stands still. */
  readonly soundEnabled: boolean;
  /** The track is heard, or stands still; effects play either way. */
  readonly musicEnabled: boolean;
  /** The effect playing, or the track when none is; nothing before either was asked for. */
  readonly playing: S | undefined;
  /** Puts a track behind the effects, from its beginning. It is heard from `playTrack` on. */
  enqueue(track: S & Track): void;
  /** Goes to the track, and ends the effect that plays. */
  playTrack(): void;
  /**
   * Plays an effect in the place of what plays. Without `restart`, the effect that was started last goes on
   * from where it is, also when it has ended.
   */
  playEffect(effect: S, options?: { readonly restart: boolean }): void;
  /** Ends this effect, if it is the one playing. */
  stopEffect(effect: S): void;
  /** Sounds a burst of noise at once, whatever plays. */
  playNoise(noise: Noise): void;
  toggleSound(): void;
  toggleMusic(): void;
  /** Silence until the next tick. */
  silence(): void;
  /** The next moment of the sound: two steps of what plays, then what is new of it to the output. */
  tick(): void;
}
