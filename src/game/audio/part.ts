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

/** One voice of the score: where it is in its track, and the pitch it is sounding. */
export class PlayingPart {
  // Where the voice is in its track: a bar (phrase) and the next event of that phrase.
  private cue: SoundCue | null = null;
  private part: ScorePart | null = null;
  private bar = 0;
  private nextEvent = 0;
  // What the voice is sounding. The voice hands its pitch and gate to the speaker through the
  // VoiceSignal given to advance(); only the audio tests read these fields directly.
  private remainingSteps = 0;
  private legato = false;
  private gateOpen = false;
  private note = 'hold';
  private targetHz = 0;
  private frequencyHz = 0;
  // The pitch's octave and the vibrato oscillator, which only this class reads.
  private octave = 0;
  private restartVibrato = false;
  private vibratoHz = 0;
  private vibratoSteps = 0;
  private vibratoRising = false;
  private previousVibratoTargetHz = 0;
  constructor(private instrument: ScoreInstrument) {}

  /** Carry on from a saved performance; whatever the state leaves out keeps its value. */
  resume(state: VoiceState): this {
    this.note = state.note ?? this.note;
    this.octave = state.octave ?? this.octave;
    this.targetHz = state.targetHz ?? this.targetHz;
    this.frequencyHz = state.frequencyHz ?? this.frequencyHz;
    this.remainingSteps = state.remainingSteps ?? this.remainingSteps;
    this.restartVibrato = state.restartVibrato ?? this.restartVibrato;
    this.vibratoHz = state.vibratoHz ?? this.vibratoHz;
    this.vibratoSteps = state.vibratoSteps ?? this.vibratoSteps;
    this.vibratoRising = state.vibratoRising ?? this.vibratoRising;
    this.previousVibratoTargetHz = state.previousVibratoTargetHz ?? this.previousVibratoTargetHz;

    return this;
  }

  get active(): boolean {
    return this.part !== null;
  }

  start(cue: SoundCue, part: ScorePart, bar = 0, nextEvent = 0): void {
    this.cue = cue;
    this.part = part;
    this.bar = bar;
    this.nextEvent = nextEvent;
    this.remainingSteps = 0;
  }

  stop(): void {
    this.part = null;
    this.legato = false;
    this.gateOpen = false;
    // A leading hold in a replacement effect inherits the previous voice's
    // frequency and vibrato phase. Its old transposition and slide end here.
    this.instrument = { ...this.instrument, transpose: 0, glideHz: null };
  }

  private readEvent(): ScoreEvent | undefined {
    const part = this.part;
    const cue = this.cue;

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

  private restartWave(vibrato: Vibrato): void {
    this.vibratoSteps = Math.floor(vibrato.halfCycleSteps / 2);
    this.vibratoRising = true;
    this.restartVibrato = false;
  }

  private modulate(): void {
    const { glideHz, vibrato } = this.instrument;

    if (glideHz !== null) {
      this.glide(glideHz, vibrato);
    } else if (vibrato) {
      this.retuneVibrato(vibrato);
    } else {
      this.frequencyHz = this.targetHz;
    }

    if (vibrato) {
      this.sweepVibrato(vibrato);
    }
  }

  /** Slides the frequency one step towards the target; a vibrato patch follows the slide. */
  private glide(glideHz: number, vibrato: ScoreInstrument['vibrato']): void {
    if (this.frequencyHz !== this.targetHz) {
      const rising = this.frequencyHz < this.targetHz;
      const step = atOctave(glideHz, this.octave);
      const changed = sweepFrequency(this.frequencyHz + (rising ? step : -step));

      this.frequencyHz = rising
        ? Math.min(changed, this.targetHz)
        : Math.max(changed, this.targetHz);
    }

    // A slide-only patch leaves the previous vibrato oscillator parked. A
    // replacement patch can continue that phase even after several glides.
    if (vibrato) {
      this.vibratoHz = this.frequencyHz;

      if (this.restartVibrato) {
        this.restartWave(vibrato);
      }
    }
  }

  /** A vibrato patch without a glide starts a new wave when the target left its refresh band. */
  private retuneVibrato(vibrato: Vibrato): void {
    // Two targets a complete refresh band apart share the old vibrato phase.
    if (!sameRefreshOffset(this.previousVibratoTargetHz, this.targetHz)) {
      this.previousVibratoTargetHz = this.targetHz;
      this.vibratoHz = this.targetHz;
      this.restartWave(vibrato);
    }
  }

  /** One step of the vibrato wave; a stepped patch takes it on only two steps of each half cycle. */
  private sweepVibrato(vibrato: Vibrato): void {
    this.vibratoSteps--;

    if (this.vibratoSteps < 0) {
      this.vibratoSteps = vibrato.halfCycleSteps - 1;
      this.vibratoRising = !this.vibratoRising;
    }

    this.vibratoHz = sweepFrequency(
      this.vibratoHz + (this.vibratoRising ? vibrato.stepHz : -vibrato.stepHz),
    );

    if (
      !vibrato.stepped ||
      this.vibratoSteps === 0 ||
      this.vibratoSteps === Math.floor(vibrato.halfCycleSteps / 2)
    ) {
      this.frequencyHz = this.vibratoHz;
    }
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
    let event = this.readEvent();

    while (event?.kind === 'instrument') {
      const patch = instruments[event.instrument];

      if (!patch) {
        throw new Error(`Missing score instrument ${event.instrument}`);
      }

      this.instrument = patch;
      this.gateOpen = patch.gateOpen;
      event = this.readEvent();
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
      musicLead.restartVibrato = true;
    }

    this.legato = event.legato;
    this.remainingSteps = event.steps;
  }
}
