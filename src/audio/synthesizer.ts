import type {
  Beat,
  Instrument,
  Noise,
  Pitch,
  Sound,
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
/** The octaves there are; a note transposed out of them is silent. */
const OCTAVES = 16;
/** The pitch of each note in octave 0. */
const NOTES: Readonly<Record<Pitch, number>> = {
  C: 268,
  'C#': 284,
  D: 301,
  'D#': 318,
  E: 337,
  F: 358,
  'F#': 379,
  G: 401,
  'G#': 425,
  A: 451,
  'A#': 477,
  B: 506,
};

const STEPS_PER_TICK = 2;
const VOICES = 3;

function wrap(pitch: number): number {
  return ((pitch % PITCH_RANGE) + PITCH_RANGE) % PITCH_RANGE;
}

function atOctave(pitch: number, octave: number): number {
  return octave >= 0 && octave < OCTAVES ? wrap(pitch * 2 ** octave) : 0;
}

/** The wave of a vibrato. A voice keeps it from one note to the next, and from one instrument to the next. */
class Wave {
  pitch = 0;
  /** The note the wave was last started for; none yet. */
  private note: number | undefined;
  private stepsLeft = 0;
  private rising = false;

  private start(note: number, { halfCycleSteps }: Vibrato): void {
    this.note = note;
    this.stepsLeft = Math.floor(halfCycleSteps / 2);
    this.rising = true;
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

/** Plays one voice of a sound, a step at a time. Its pitch and its wave outlast the sound. */
class Channel {
  /** What is heard of it: its pitch, and whether the note is still struck. */
  readonly heard = { pitch: 0, struck: false };
  private performance: Iterator<undefined, void> | undefined;
  private instrument: Instrument = {};
  private readonly wave = new Wave();
  private octave = 0;
  /** The pitch of the note, and the one the voice is at on its way there. */
  private note = 0;
  private pitch = 0;
  private struck = false;
  private tied = false;
  private stepsLeft = 0;

  get playing(): boolean {
    return this.performance !== undefined;
  }

  /** Begins a voice; without one the channel rests. */
  start(voice: Voice | undefined): void {
    this.release();
    this.performance = voice && this.perform(voice());
  }

  /** Ends the note. A hold that comes next keeps its pitch and vibrato; its transposition and slide end here. */
  private release(): void {
    const { vibrato } = this.instrument;

    this.instrument = vibrato ? { vibrato } : {};
    this.struck = false;
    this.tied = false;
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
      this.release();

      return;
    }

    this.heard.pitch = this.pitch;
    this.heard.struck = this.struck;
  }

  /** Plays the beats of a voice: one `yield` a step. */
  private *perform(beats: Iterable<Beat>): Generator<undefined, void> {
    for (const beat of beats) {
      if (beat.kind === 'instrument') {
        this.instrument = beat.instrument;
        continue;
      }

      this.begin(beat);

      for (this.stepsLeft = beat.steps; this.stepsLeft > 0; this.stepsLeft--) {
        if (this.stepsLeft === 1 && beat.steps > 1 && !beat.tied) {
          this.struck = false;
        }

        this.modulate();
        yield;
      }
    }
  }

  private begin(beat: Exclude<Beat, { kind: 'instrument' }>): void {
    if (beat.kind === 'note') {
      this.octave = beat.octave + (this.instrument.transpose ?? 0);
      this.note = atOctave(NOTES[beat.pitch], this.octave);
      this.struck = true;
    }

    if (!this.tied) {
      this.pitch = this.note;
    }

    this.tied = beat.tied;
  }

  /** Moves the pitch one step, as the instrument has it. */
  private modulate(): void {
    const { glide, vibrato } = this.instrument;

    if (glide !== undefined) {
      this.slide(atOctave(glide, this.octave));
    } else if (!vibrato) {
      this.pitch = this.note;
    }

    if (!vibrato) {
      return;
    }

    if (glide !== undefined) {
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

function channels(): readonly Channel[] {
  return Array.from({ length: VOICES }, () => new Channel());
}

/** Plays a track and the effects over it, on an output that sounds one tone at a time. */
export class Synthesizer<S extends Sound = Sound> implements SoundSystem<S> {
  soundEnabled = true;
  musicEnabled = true;

  private track: (S & Track) | undefined;
  /** What plays: an effect or the track. */
  private selected: S | undefined;
  /** What the channels were started for last, and whether to start it again all the same. */
  private started: S | undefined;
  private restartPending = false;
  /** Steps until the track comes back, and the steps it has played towards the next one it regrows. */
  private pause = 0;
  private regrowth = 0;

  private readonly music = channels();
  private readonly effects = channels();
  /** The channels that are heard: the music's or the effects'. */
  private audible = this.effects;

  private readonly firstOutlet = new Outlet();
  private readonly thirdOutlet = new Outlet();
  private thirdHeardLast = false;

  /**
   * @param output Where the sound goes.
   * @param before The effect that counts as the last one played: what a first effect that begins with a hold
   * carries on from.
   */
  constructor(
    private readonly output: SoundOutput,
    before?: Sound,
  ) {
    if (before) {
      start(this.effects, before);

      while (this.effects.some(({ playing }) => playing)) {
        step(this.effects);
      }

      quiet(this.effects);
    }
  }

  get playing(): S | undefined {
    return this.selected;
  }

  enqueue(track: S & Track): void {
    this.track = track;
    this.pause = track.pauseSteps;
    this.regrowth = 0;
    start(this.music, track);

    for (let over = 0; over < track.entersAfterSteps; over++) {
      step(this.music);
    }
  }

  playTrack(): void {
    this.selected = this.track;
  }

  playEffect(effect: S, { restart } = { restart: true }): void {
    this.selected = effect;
    this.restartPending ||= restart;
  }

  stopEffect(effect: S): void {
    if (this.selected === effect) {
      this.playTrack();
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

  private stepTrack(track: S & Track, starts: boolean): void {
    if (starts) {
      if (this.pause > 0) {
        this.pause--;

        return;
      }

      this.hear(track, this.music);
    }

    if (this.pause < track.pauseSteps && ++this.regrowth === track.pauseRegrowsEvery) {
      this.regrowth = 0;
      this.pause++;
    }

    step(this.music);
  }

  /** The first step of an effect only gets its voices ready. After its last one the track comes back. */
  private stepEffect(effect: S, starts: boolean): void {
    this.pause = this.track?.pauseSteps ?? 0;

    if (starts) {
      this.hear(effect, this.effects);
      start(this.effects, effect);

      return;
    }

    if (step(this.effects) === 'ended') {
      this.playTrack();
    }
  }

  private hear(sound: S, audible: readonly Channel[]): void {
    this.started = sound;
    this.restartPending = false;
    this.audible = audible;
    quiet(audible);
  }

  /** Asks the output for what is new; when the first and the third voice both have something, they take turns. */
  private refresh(): void {
    const [first, , third] = this.audible;
    const firstPitch = first && this.firstOutlet.next(first.heard);
    const thirdPitch = third && this.thirdOutlet.next(third.heard);

    const useThird = thirdPitch !== undefined && (firstPitch === undefined || !this.thirdHeardLast);
    const pitch = useThird ? thirdPitch : firstPitch;

    if (pitch === undefined) {
      this.silence();

      return;
    }

    this.thirdHeardLast = useThird;
    this.output.playTone(pitch * HERTZ_PER_UNIT);
  }
}

function start(voices: readonly Channel[], sound: Sound): void {
  for (const [index, channel] of voices.entries()) {
    channel.start(sound.voices[index]);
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
