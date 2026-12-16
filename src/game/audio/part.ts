import type {
  ScoreEvent,
  ScoreInstrument,
  ScoreInstruments,
  ScorePart,
  SoundCue,
  Vibrato,
} from './music.js';
import { sameRefreshOffset, sweepFrequency } from './pc-speaker-model.js';

/** What a part plays: a tone or a rest, not an instrument change. */
type NoteEvent = Exclude<ScoreEvent, { kind: 'instrument' }>;

/** Octaves the speaker's tone table covers; a transposition beyond them is silent. */
const OCTAVE_COUNT = 16;

function isTabulatedOctave(octave: number): boolean {
  return octave >= 0 && octave < OCTAVE_COUNT;
}

function atOctave(frequencyHz: number, octave: number): number {
  // Out-of-range transpositions in the octave sweeps collapse to zero. In-range
  // sweeps fold at the measured upper edge and can become audible again.
  return isTabulatedOctave(octave) ? sweepFrequency(frequencyHz * 2 ** octave) : 0;
}

export interface VoiceSignal {
  frequencyHz: number;
  triggered: boolean;
}

/** A voice's saved performance: what it was sounding and the vibrato phase it carries on from. */
export interface VoiceState {
  readonly note?: string;
  readonly octave?: number;
  readonly targetHz?: number;
  readonly frequencyHz?: number;
  readonly remainingSteps?: number;
  readonly restartVibrato?: boolean;
  readonly vibratoHz?: number;
  readonly vibratoSteps?: number;
  readonly vibratoRising?: boolean;
  readonly previousVibratoTargetHz?: number;
}

/** Where a voice is in its track: a bar (a named phrase) and the next event of that phrase. */
class TrackCursor {
  private cue: SoundCue | null = null;
  private part: ScorePart | null = null;
  private bar = 0;
  private nextEvent = 0;

  get active(): boolean {
    return this.part !== null;
  }

  start(cue: SoundCue, part: ScorePart, bar: number, nextEvent: number): void {
    this.cue = cue;
    this.part = part;
    this.bar = bar;
    this.nextEvent = nextEvent;
  }

  stop(): void {
    this.part = null;
  }

  /** The next event, going round a loop; the end of a track without one stops the cursor. */
  next(): ScoreEvent | undefined {
    const { cue, part } = this;

    if (!part || !cue) {
      return;
    }

    for (;;) {
      if (this.bar === part.bars.length) {
        if (part.loopFrom === null) {
          this.stop();

          return;
        }

        this.bar = part.loopFrom;
      }

      const phrase = cue.phrases[part.bars[this.bar] ?? ''];

      if (!phrase) {
        throw new Error(`Missing phrase in ${cue.name} at bar ${String(this.bar)}`);
      }

      const event = phrase[this.nextEvent];

      if (event) {
        this.nextEvent++;

        return event;
      }

      this.bar++;
      this.nextEvent = 0;
    }
  }
}

/**
 * The oscillator of an instrument's vibrato: the pitch it swings around, how many steps are left of
 * the half cycle and its direction. A new wave starts at the middle of a half cycle, rising.
 */
class VibratoWave {
  hz = 0;
  stepsLeft = 0;
  rising = false;
  /** The target the wave last started for, to tell a new refresh band from the same one. */
  previousTargetHz = 0;
  /** Whether the next glide or retune starts a new wave: set by every untied onset. */
  restartPending = false;

  private restart(vibrato: Vibrato): void {
    this.stepsLeft = Math.floor(vibrato.halfCycleSteps / 2);
    this.rising = true;
    this.restartPending = false;
  }

  /** A slide carries the wave with it; a new onset since the last slide starts it afresh. */
  followSlide(frequencyHz: number, vibrato: Vibrato): void {
    this.hz = frequencyHz;

    if (this.restartPending) {
      this.restart(vibrato);
    }
  }

  /** Without a slide a new wave starts when the target left its refresh band. */
  retune(targetHz: number, vibrato: Vibrato): void {
    // Two targets a complete refresh band apart share the old vibrato phase.
    if (!sameRefreshOffset(this.previousTargetHz, targetHz)) {
      this.previousTargetHz = targetHz;
      this.hz = targetHz;
      this.restart(vibrato);
    }
  }

  /** One step of the wave; whether the voice takes it on (a stepped patch only at two points). */
  step(vibrato: Vibrato): boolean {
    this.stepsLeft--;

    if (this.stepsLeft < 0) {
      this.stepsLeft = vibrato.halfCycleSteps - 1;
      this.rising = !this.rising;
    }

    this.hz = sweepFrequency(this.hz + (this.rising ? vibrato.stepHz : -vibrato.stepHz));

    return (
      !vibrato.stepped ||
      this.stepsLeft === 0 ||
      this.stepsLeft === Math.floor(vibrato.halfCycleSteps / 2)
    );
  }
}

/** One voice of the score: where it is in its track, the note it holds and the pitch it sounds. */
export class PlayingPart {
  private readonly cursor = new TrackCursor();
  private readonly wave = new VibratoWave();
  // What the voice is sounding. The voice hands its pitch and gate to the speaker through the
  // VoiceSignal given to advance(); only the audio tests read these fields directly.
  private remainingSteps = 0;
  private legato = false;
  private gateOpen = false;
  private note = 'hold';
  private targetHz = 0;
  private frequencyHz = 0;
  private octave = 0;
  constructor(private instrument: ScoreInstrument) {}

  /** Carry on from a saved performance; whatever the state leaves out keeps its value. */
  resume(state: VoiceState): this {
    const { wave } = this;

    this.note = state.note ?? this.note;
    this.octave = state.octave ?? this.octave;
    this.targetHz = state.targetHz ?? this.targetHz;
    this.frequencyHz = state.frequencyHz ?? this.frequencyHz;
    this.remainingSteps = state.remainingSteps ?? this.remainingSteps;
    wave.restartPending = state.restartVibrato ?? wave.restartPending;
    wave.hz = state.vibratoHz ?? wave.hz;
    wave.stepsLeft = state.vibratoSteps ?? wave.stepsLeft;
    wave.rising = state.vibratoRising ?? wave.rising;
    wave.previousTargetHz = state.previousVibratoTargetHz ?? wave.previousTargetHz;

    return this;
  }

  get active(): boolean {
    return this.cursor.active;
  }

  start(cue: SoundCue, part: ScorePart, bar = 0, nextEvent = 0): void {
    this.cursor.start(cue, part, bar, nextEvent);
    this.remainingSteps = 0;
  }

  stop(): void {
    this.cursor.stop();
    this.release();
  }

  /** What a voice that has ended leaves behind. */
  private release(): void {
    this.legato = false;
    this.gateOpen = false;
    // A leading hold in a replacement effect inherits the previous voice's
    // frequency and vibrato phase. Its old transposition and slide end here.
    this.instrument = { ...this.instrument, transpose: 0, glideHz: null };
  }

  /** Every untied onset of another voice rearms this one's vibrato; its next glide observes it. */
  rearmVibrato(): void {
    this.wave.restartPending = true;
  }

  private modulate(): void {
    const { glideHz, vibrato } = this.instrument;

    if (glideHz !== null) {
      this.glide(glideHz);

      // A slide-only patch leaves the previous vibrato oscillator parked. A
      // replacement patch can continue that phase even after several glides.
      if (vibrato) {
        this.wave.followSlide(this.frequencyHz, vibrato);
      }
    } else if (vibrato) {
      this.wave.retune(this.targetHz, vibrato);
    } else {
      this.frequencyHz = this.targetHz;
    }

    if (vibrato && this.wave.step(vibrato)) {
      this.frequencyHz = this.wave.hz;
    }
  }

  /** Slides the frequency one step towards the target. */
  private glide(glideHz: number): void {
    if (this.frequencyHz === this.targetHz) {
      return;
    }

    const rising = this.frequencyHz < this.targetHz;
    const step = atOctave(glideHz, this.octave);
    const changed = sweepFrequency(this.frequencyHz + (rising ? step : -step));

    this.frequencyHz = rising ? Math.min(changed, this.targetHz) : Math.max(changed, this.targetHz);
  }

  advance(instruments: ScoreInstruments, musicLead: PlayingPart, signal: VoiceSignal): void {
    if (!this.active) {
      return;
    }

    if (this.remainingSteps > 1) {
      this.remainingSteps--;

      if (this.remainingSteps === 1 && !this.legato) {
        this.gateOpen = false;
      }
    } else {
      const event = this.readNote(instruments);

      if (!event) {
        return;
      }

      this.startNote(event, musicLead);
    }

    this.modulate();
    signal.frequencyHz = this.frequencyHz;
    signal.triggered = this.gateOpen;
  }

  /** The next tone or rest of the part; instrument changes before it take effect on the way. */
  private readNote(instruments: ScoreInstruments): NoteEvent | undefined {
    let event = this.cursor.next();

    while (event?.kind === 'instrument') {
      const patch = instruments[event.instrument];

      if (!patch) {
        throw new Error(`Missing score instrument ${event.instrument}`);
      }

      this.instrument = patch;
      this.gateOpen = patch.gateOpen;
      event = this.cursor.next();
    }

    if (!event && !this.active) {
      this.release();
    }

    return event;
  }

  private startNote(event: NoteEvent, musicLead: PlayingPart): void {
    if (event.kind === 'tone') {
      this.note = event.name;
      this.octave = event.octave + this.instrument.transpose;
      this.targetHz = isTabulatedOctave(this.octave)
        ? sweepFrequency(event.frequencyHz * 2 ** this.instrument.transpose)
        : 0;
      this.gateOpen = true;
    } else {
      this.note = 'hold';
    }

    if (!this.legato) {
      this.frequencyHz = this.targetHz;
      // Every untied onset rearms the music lead, including effect onsets
      // while that lead is suspended. The next lead glide observes it.
      musicLead.rearmVibrato();
    }

    this.legato = event.legato;
    this.remainingSteps = event.steps;
  }
}
