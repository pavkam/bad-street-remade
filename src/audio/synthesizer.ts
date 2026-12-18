import { createComposer } from './composer.js';
import type {
  Beat,
  Noise,
  Pitch,
  SoundOutput,
  SoundSystem,
  Track,
  Vibrato,
  Voice,
} from './index.js';

/*
 * Pitches are whole numbers of one small unit, from 0 up to PITCH_RANGE, where they wrap round: a slide that
 * leaves at one end comes back at the other, which is heard in the falling effects. COARSE units are one
 * coarse step; what is below LOWEST_PITCH is not heard. These are what one hears of the original's speaker.
 */
const HERTZ_PER_UNIT = 0.061133012491096164;
const PITCH_RANGE = 65536;
const COARSE = 256;
const LOWEST_PITCH = 768;
/** The pitch of each note in octave 0. */
const NOTES: Readonly<Record<Pitch, number>> = {
  C: 268,
  CSharp: 284,
  D: 301,
  DSharp: 318,
  E: 337,
  F: 358,
  FSharp: 379,
  G: 401,
  GSharp: 425,
  A: 451,
  ASharp: 477,
  B: 506,
};

const STEPS_PER_TICK = 2;
const VOICES = 2;

function wrap(pitch: number): number {
  return ((pitch % PITCH_RANGE) + PITCH_RANGE) % PITCH_RANGE;
}

function atOctave(pitch: number, octave: number): number {
  return wrap(pitch * 2 ** octave);
}

interface Wave {
  pitch: number;
  follow(pitch: number, vibrato: Vibrato): void;
  swingAround(note: number, vibrato: Vibrato): void;
  step(vibrato: Vibrato): boolean;
}

/** The wave of a vibrato. A voice keeps it from one note to the next. */
function wave(): Wave {
  let lastNote: number | undefined;
  let stepsLeft = 0;
  let rising = false;

  function start(note: number, { halfCycleSteps, begins }: Vibrato): void {
    lastNote = note;
    stepsLeft = begins === undefined ? Math.floor(halfCycleSteps / 2) : halfCycleSteps;
    rising = begins !== 'falling';
  }

  return {
    pitch: 0,

    /** A sliding pitch carries the wave along. */
    follow(pitch: number, vibrato: Vibrato): void {
      this.pitch = pitch;

      if (lastNote === undefined) {
        start(pitch, vibrato);
      }
    },

    /** A new note starts the wave again, unless it is a whole number of coarse steps from the last one. */
    swingAround(note: number, vibrato: Vibrato): void {
      if (lastNote === undefined || (note - lastNote) % COARSE !== 0) {
        this.pitch = note;
        start(note, vibrato);
      }
    },

    /** Moves the wave one step; whether the voice takes its pitch. */
    step({ depth, halfCycleSteps, stepped = false }: Vibrato): boolean {
      stepsLeft--;

      if (stepsLeft < 0) {
        stepsLeft = halfCycleSteps - 1;
        rising = !rising;
      }

      this.pitch = wrap(this.pitch + (rising ? depth : -depth));

      return !stepped || stepsLeft === 0 || stepsLeft === Math.floor(halfCycleSteps / 2);
    },
  };
}

interface Channel {
  readonly heard: { pitch: number; struck: boolean };
  readonly playing: boolean;
  readonly wave: Wave;
  octave: number;
  note: number;
  pitch: number;
  struck: boolean;
  tied: boolean;
  stepsLeft: number;
  quiet(): void;
  step(): void;
  modulate(beat: Beat): void;
}

/** Plays one voice of a sound, a step at a time. Without a voice the channel rests. */
function channel(voice: Voice | undefined): Channel {
  let performance = voice && perform(voice(createComposer()));
  const state: Channel = {
    heard: { pitch: 0, struck: false },
    wave: wave(),
    octave: 0,
    /** The pitch of the note, and the one the voice is at on its way there. */
    note: 0,
    pitch: 0,
    struck: false,
    tied: false,
    stepsLeft: 0,

    get playing(): boolean {
      return performance !== undefined;
    },

    quiet(): void {
      this.heard.pitch = 0;
      this.heard.struck = false;
    },

    step(): void {
      if (performance === undefined) {
        return;
      }

      if (performance.next().done === true) {
        performance = undefined;

        return;
      }

      this.heard.pitch = this.pitch;
      this.heard.struck = this.struck;
    },

    /** Moves the pitch one step, as the beat has it. */
    modulate({ slide, vibrato }: Beat): void {
      if (slide !== undefined) {
        slideTowardNote(atOctave(slide, this.octave));
      } else if (!vibrato) {
        this.pitch = this.note;
      }

      if (!vibrato) {
        return;
      }

      if (slide !== undefined) {
        this.wave.follow(this.pitch, vibrato);
      } else {
        this.wave.swingAround(this.note, vibrato);
      }

      if (this.wave.step(vibrato)) {
        this.pitch = this.wave.pitch;
      }
    },
  };

  return state;

  /** Plays the beats of a voice: one `yield` a step. */
  function* perform(beats: Iterable<Beat>): Generator<undefined, void> {
    for (const beat of beats) {
      begin(beat);

      for (state.stepsLeft = beat.steps; state.stepsLeft > 0; state.stepsLeft--) {
        if (state.stepsLeft === 1 && beat.steps > 1 && !beat.tied) {
          state.struck = false;
        }

        state.modulate(beat);
        yield;
      }
    }
  }

  function begin({ sounds, tied }: Beat): void {
    if (sounds === 'rest') {
      state.note = 0;
      state.struck = false;
    } else if (sounds !== 'hold') {
      state.octave = sounds.octave;
      state.note = atOctave(NOTES[sounds.pitch], state.octave);
      state.struck = true;
    }

    if (!state.tied) {
      state.pitch = state.note;
    }

    state.tied = tied;
  }

  function slideTowardNote(distance: number): void {
    if (state.pitch < state.note) {
      state.pitch = Math.min(wrap(state.pitch + distance), state.note);
    } else if (state.pitch > state.note) {
      state.pitch = Math.max(wrap(state.pitch - distance), state.note);
    }
  }
}

/**
 * What the output was last asked for by one voice. A voice asks again only for something new, one thing a
 * tick: first another coarse step, then the pitch within it, then the note that is still struck.
 */
function outlet(): (heard: Channel['heard']) => number | undefined {
  let lastCoarse = 0;
  let lastFine = 0;

  return (heard) => {
    const { pitch } = heard;

    if (pitch < LOWEST_PITCH) {
      return undefined;
    }

    const coarse = Math.floor(pitch / COARSE);
    const fine = pitch % COARSE;

    if (coarse !== lastCoarse) {
      lastCoarse = coarse;
    } else if (fine !== lastFine) {
      lastFine = fine;
    } else if (heard.struck) {
      heard.struck = false;
    } else {
      return undefined;
    }

    return pitch;
  };
}

interface Mixer {
  secondHeardLast: boolean;
  next(voices: readonly Channel[]): number | undefined;
}

/** What the output is asked for: one tone at a time, so the two voices take turns. */
function mixer(): Mixer {
  const firstOutlet = outlet();
  const secondOutlet = outlet();

  return {
    secondHeardLast: false,
    /** The pitch to ask for now, or nothing. */
    next([first, second]: readonly Channel[]): number | undefined {
      const firstPitch = first && firstOutlet(first.heard);
      const secondPitch = second && secondOutlet(second.heard);
      const useSecond =
        secondPitch !== undefined && (firstPitch === undefined || !this.secondHeardLast);
      const pitch = useSecond ? secondPitch : firstPitch;

      if (pitch !== undefined) {
        this.secondHeardLast = useSecond;
      }

      return pitch;
    },
  };
}

function channels(track?: Track): readonly Channel[] {
  return Array.from({ length: VOICES }, (_, index) => channel(track?.voices[index]));
}

interface Synthesizer extends SoundSystem {
  output: SoundOutput;
  soundEnabled: boolean;
  musicEnabled: boolean;
  track: Track | undefined;
  selected: Track | undefined;
  priority: number;
  asked: string | undefined;
  started: Track | undefined;
  restartPending: boolean;
  pause: number;
  music: readonly Channel[];
  effects: readonly Channel[];
  mixer: Mixer;
  audible: readonly Channel[];
  step(): void;
  stepTrack(track: Track, starts: boolean): void;
  stepEffect(effect: Track, starts: boolean): void;
  begin(track: Track): void;
  refresh(): void;
}

/** Plays music and the effects over it, on an output that sounds one tone at a time. */
export function synthesizer(output: SoundOutput): SoundSystem {
  const effects = channels();
  const audio: Synthesizer = {
    output,
    soundEnabled: true,
    musicEnabled: true,
    track: undefined,
    /** What plays, either an effect or the music. */
    selected: undefined,
    /** Every effect plays over the music. */
    priority: -Infinity,
    asked: undefined,
    /** What was started last, and whether to start it again all the same. */
    started: undefined,
    restartPending: false,
    /** Steps until the music is heard, once it is its turn. */
    pause: 0,
    music: channels(),
    effects,
    mixer: mixer(),
    audible: effects,

    get playing(): Track | undefined {
      return this.selected;
    },

    get reason(): string | undefined {
      return this.asked;
    },

    enqueue(track: Track): void {
      this.track = track;
      this.pause = track.pauseSteps;
      this.music = channels(track);

      for (let over = 0; over < track.entersAfterSteps; over++) {
        step(this.music);
      }
    },

    playMusic(): void {
      this.selected = this.track;
      this.priority = -Infinity;
      this.asked = undefined;
      this.restartPending = false;
    },

    play(effect: Track, priority: number, reason: string): void {
      if (priority <= this.priority) {
        return;
      }

      this.selected = effect;
      this.priority = priority;
      this.asked = reason;
      this.restartPending = true;
    },

    stop(effect: Track): void {
      if (this.selected === effect) {
        this.playMusic();
      }
    },

    playNoise(noise: Noise): void {
      this.output.playNoise(noise);
    },

    toggleSound(): void {
      this.soundEnabled = !this.soundEnabled;
      this.silence();
    },

    toggleMusic(): void {
      this.musicEnabled = !this.musicEnabled;
      this.silence();
    },

    silence(): void {
      this.output.silence();
    },

    tick(): void {
      if (!this.soundEnabled) {
        return;
      }

      if (this.selected === this.track && !this.musicEnabled) {
        this.silence();

        return;
      }

      for (let count = 0; count < STEPS_PER_TICK; count++) {
        this.step();
      }

      this.refresh();
    },

    step(): void {
      const { selected, track } = this;

      if (selected === undefined) {
        return;
      }

      const starts = this.restartPending || this.started !== selected;

      if (selected === track) {
        this.stepTrack(track, starts);
      } else {
        this.stepEffect(selected, starts);
      }
    },

    stepTrack(track: Track, starts: boolean): void {
      if (starts) {
        if (this.pause > 0) {
          this.pause--;

          return;
        }

        this.begin(track);
        quiet(this.music);
      }

      this.audible = this.music;
      step(this.music);
    },

    /** The first step of an effect only gets its voices ready. After its last one the music comes back. */
    stepEffect(effect: Track, starts: boolean): void {
      this.pause = this.track?.pauseSteps ?? 0;

      if (starts) {
        this.begin(effect);
        // Each effect starts with fresh channels and a fresh mixer so it always sounds the same.
        this.effects = channels(effect);
        this.mixer = mixer();
        this.audible = this.effects;

        return;
      }

      if (step(this.effects) === 'ended') {
        this.playMusic();
      }
    },

    begin(track: Track): void {
      this.started = track;
      this.restartPending = false;
    },

    /** Asks the output for what is new. */
    refresh(): void {
      const pitch = this.mixer.next(this.audible);

      if (pitch === undefined) {
        this.silence();

        return;
      }

      this.output.playTone(pitch * HERTZ_PER_UNIT);
    },
  };

  return audio;
}

/** One step of every voice; whether the last of them ended on it. */
function step(voices: readonly Channel[]): 'ended' | 'continues' {
  const played = voices.some(({ playing }) => playing);

  for (const channel of voices) {
    channel.step();
  }

  return played && !voices.some(({ playing }) => playing) ? 'ended' : 'continues';
}

function quiet(voices: readonly Channel[]): void {
  for (const channel of voices) {
    channel.quiet();
  }
}
