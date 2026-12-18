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

/** The wave of a vibrato. A voice keeps it from one note to the next. */
class Wave {
  pitch = 0;
  /** The note the wave was last started for; none yet. */
  private note: number | undefined;
  private stepsLeft = 0;
  private rising = false;

  private start(note: number, { halfCycleSteps, begins }: Vibrato): void {
    this.note = note;
    this.stepsLeft = begins === undefined ? Math.floor(halfCycleSteps / 2) : halfCycleSteps;
    this.rising = begins !== 'falling';
  }

  /** A sliding pitch carries the wave along. */
  follow(pitch: number, vibrato: Vibrato): void {
    this.pitch = pitch;

    if (this.note === undefined) {
      this.start(pitch, vibrato);
    }
  }

  /** A new note starts the wave again, unless it is a whole number of coarse steps from the last one. */
  swingAround(note: number, vibrato: Vibrato): void {
    if (this.note === undefined || (note - this.note) % COARSE !== 0) {
      this.pitch = note;
      this.start(note, vibrato);
    }
  }

  /** Moves the wave one step; whether the voice takes its pitch. */
  step({ depth, halfCycleSteps, stepped = false }: Vibrato): boolean {
    this.stepsLeft--;

    if (this.stepsLeft < 0) {
      this.stepsLeft = halfCycleSteps - 1;
      this.rising = !this.rising;
    }

    this.pitch = wrap(this.pitch + (this.rising ? depth : -depth));

    return !stepped || this.stepsLeft === 0 || this.stepsLeft === Math.floor(halfCycleSteps / 2);
  }
}

/** Plays one voice of a sound, a step at a time. It is made for that sound, so nothing outlasts it. */
class Channel {
  /** What is heard of it: its pitch, and whether the note is still struck. */
  readonly heard = { pitch: 0, struck: false };
  private performance: Iterator<undefined, void> | undefined;
  private readonly wave = new Wave();
  private octave = 0;
  /** The pitch of the note, and the one the voice is at on its way there. */
  private note = 0;
  private pitch = 0;
  private struck = false;
  private tied = false;
  private stepsLeft = 0;

  /** Without a voice the channel rests. */
  constructor(voice: Voice | undefined) {
    this.performance = voice && this.perform(voice(createComposer()));
  }

  get playing(): boolean {
    return this.performance !== undefined;
  }

  quiet(): void {
    this.heard.pitch = 0;
    this.heard.struck = false;
  }

  step(): void {
    if (this.performance === undefined) {
      return;
    }

    if (this.performance.next().done === true) {
      this.performance = undefined;

      return;
    }

    this.heard.pitch = this.pitch;
    this.heard.struck = this.struck;
  }

  /** Plays the beats of a voice: one `yield` a step. */
  private *perform(beats: Iterable<Beat>): Generator<undefined, void> {
    for (const beat of beats) {
      this.begin(beat);

      for (this.stepsLeft = beat.steps; this.stepsLeft > 0; this.stepsLeft--) {
        if (this.stepsLeft === 1 && beat.steps > 1 && !beat.tied) {
          this.struck = false;
        }

        this.modulate(beat);
        yield;
      }
    }
  }

  private begin({ sounds, tied }: Beat): void {
    if (sounds === 'rest') {
      this.note = 0;
      this.struck = false;
    } else if (sounds !== 'hold') {
      this.octave = sounds.octave;
      this.note = atOctave(NOTES[sounds.pitch], this.octave);
      this.struck = true;
    }

    if (!this.tied) {
      this.pitch = this.note;
    }

    this.tied = tied;
  }

  /** Moves the pitch one step, as the beat has it. */
  private modulate({ slide, vibrato }: Beat): void {
    if (slide !== undefined) {
      this.slide(atOctave(slide, this.octave));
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
  }

  private slide(distance: number): void {
    if (this.pitch < this.note) {
      this.pitch = Math.min(wrap(this.pitch + distance), this.note);
    } else if (this.pitch > this.note) {
      this.pitch = Math.max(wrap(this.pitch - distance), this.note);
    }
  }
}

/**
 * What the output was last asked for by one voice. A voice asks again only for something new, one thing a
 * tick: first another coarse step, then the pitch within it, then the note that is still struck.
 */
class Outlet {
  private coarse = 0;
  private fine = 0;

  /** The pitch to ask for now, or nothing. */
  next(heard: Channel['heard']): number | undefined {
    const { pitch } = heard;

    if (pitch < LOWEST_PITCH) {
      return undefined;
    }

    const coarse = Math.floor(pitch / COARSE);
    const fine = pitch % COARSE;

    if (coarse !== this.coarse) {
      this.coarse = coarse;
    } else if (fine !== this.fine) {
      this.fine = fine;
    } else if (heard.struck) {
      heard.struck = false;
    } else {
      return undefined;
    }

    return pitch;
  }
}

/** What the output is asked for: one tone at a time, so the two voices take turns. */
class Mixer {
  private readonly first = new Outlet();
  private readonly second = new Outlet();
  private secondHeardLast = false;

  /** The pitch to ask for now, or nothing. */
  next([first, second]: readonly Channel[]): number | undefined {
    const firstPitch = first && this.first.next(first.heard);
    const secondPitch = second && this.second.next(second.heard);
    const useSecond =
      secondPitch !== undefined && (firstPitch === undefined || !this.secondHeardLast);
    const pitch = useSecond ? secondPitch : firstPitch;

    if (pitch !== undefined) {
      this.secondHeardLast = useSecond;
    }

    return pitch;
  }
}

function channels(track?: Track): readonly Channel[] {
  return Array.from({ length: VOICES }, (_, index) => new Channel(track?.voices[index]));
}

/** Plays music and the effects over it, on an output that sounds one tone at a time. */
export class Synthesizer implements SoundSystem {
  soundEnabled = true;
  musicEnabled = true;

  private track: Track | undefined;
  /** What plays: an effect or the music. */
  private selected: Track | undefined;
  /** The priority of the effect that plays; every effect plays over the music. */
  private priority = -Infinity;
  private asked: string | undefined;
  /** What was started last, and whether to start it again all the same. */
  private started: Track | undefined;
  private restartPending = false;
  /** Steps until the music is heard, once it is its turn. */
  private pause = 0;

  private music = channels();
  /** The channels of the effect; each effect gets new ones, and a new mixer, so it always sounds the same. */
  private effects = channels();
  private mixer = new Mixer();
  /** The channels that are heard: the music's or the effect's. */
  private audible = this.effects;

  constructor(private readonly output: SoundOutput) {}

  get playing(): Track | undefined {
    return this.selected;
  }

  get reason(): string | undefined {
    return this.asked;
  }

  enqueue(track: Track): void {
    this.track = track;
    this.pause = track.pauseSteps;
    this.music = channels(track);

    for (let over = 0; over < track.entersAfterSteps; over++) {
      step(this.music);
    }
  }

  playMusic(): void {
    this.selected = this.track;
    this.priority = -Infinity;
    this.asked = undefined;
    this.restartPending = false;
  }

  play(effect: Track, priority: number, reason: string): void {
    if (priority <= this.priority) {
      return;
    }

    this.selected = effect;
    this.priority = priority;
    this.asked = reason;
    this.restartPending = true;
  }

  stop(effect: Track): void {
    if (this.selected === effect) {
      this.playMusic();
    }
  }

  playNoise(noise: Noise): void {
    this.output.playNoise(noise);
  }

  toggleSound(): void {
    this.soundEnabled = !this.soundEnabled;
    this.silence();
  }

  toggleMusic(): void {
    this.musicEnabled = !this.musicEnabled;
    this.silence();
  }

  silence(): void {
    this.output.silence();
  }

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
  }

  private step(): void {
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
  }

  private stepTrack(track: Track, starts: boolean): void {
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
  }

  /** The first step of an effect only gets its voices ready. After its last one the music comes back. */
  private stepEffect(effect: Track, starts: boolean): void {
    this.pause = this.track?.pauseSteps ?? 0;

    if (starts) {
      this.begin(effect);
      this.effects = channels(effect);
      this.mixer = new Mixer();
      this.audible = this.effects;

      return;
    }

    if (step(this.effects) === 'ended') {
      this.playMusic();
    }
  }

  private begin(track: Track): void {
    this.started = track;
    this.restartPending = false;
  }

  /** Asks the output for what is new. */
  private refresh(): void {
    const pitch = this.mixer.next(this.audible);

    if (pitch === undefined) {
      this.silence();

      return;
    }

    this.output.playTone(pitch * HERTZ_PER_UNIT);
  }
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
