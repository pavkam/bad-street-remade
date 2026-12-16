import { requiredNamed } from '../encoding.js';
import compiled from './compiled-score.js';
import type { SoundCueId } from './sound-cues.js';

export interface Vibrato {
  readonly stepHz: number;
  readonly halfCycleSteps: number;
  readonly stepped: boolean;
}

export interface ScoreInstrument {
  readonly transpose: number;
  readonly gateOpen: boolean;
  readonly glideHz: number | null;
  readonly vibrato: Vibrato | null;
}

export type ScoreEvent =
  | { readonly kind: 'instrument'; readonly instrument: string }
  | { readonly kind: 'hold'; readonly steps: number; readonly legato: boolean }
  | {
      readonly kind: 'tone';
      readonly name: string;
      readonly frequencyHz: number;
      readonly octave: number;
      readonly steps: number;
      readonly legato: boolean;
    };

export type ScoreInstruments = Readonly<Record<string, ScoreInstrument>>;

export interface ScorePart {
  readonly name: string;
  readonly bars: readonly string[];
  readonly loopFrom: number | null;
}

export interface SoundCue {
  readonly name: string;
  /** Steps of the score that are over when the game first hears the cue (0: from its start). */
  readonly enterAfterSteps: number;
  readonly phrases: Readonly<Record<string, readonly ScoreEvent[]>>;
  readonly parts: readonly ScorePart[];
}

/** The score of the cue with this name (a `SoundCueId`). */
export function soundCue(name: SoundCueId): SoundCue {
  return requiredNamed(compiled.cues, name);
}

/** The instruments of every cue by name: how a voice's notes are shaped. */
export const SCORE_INSTRUMENTS = compiled.instruments;
/** The smallest step of pitch, in hertz: every sounded frequency is a whole number of them (measured from the recorded scores). */
export const FREQUENCY_STEP_HZ = compiled.frequencyStepHz;
