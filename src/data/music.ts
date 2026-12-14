import compiled from './compiled-score.js';
import { SOUND_CUE_NAMES } from './sound-cues.js';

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
  readonly phrases: Readonly<Record<string, readonly ScoreEvent[]>>;
  readonly parts: readonly ScorePart[];
}

/** The score of the cue with this selector. */
export function soundCue(selector: number): SoundCue {
  const name = SOUND_CUE_NAMES[selector];
  const cue = name === undefined ? undefined : compiled.cues[name];

  if (cue === undefined) {
    throw new RangeError(`No score for sound cue ${String(selector)}`);
  }

  return cue;
}

export const SCORE_INSTRUMENTS = compiled.instruments;
export const FREQUENCY_STEP_HZ = compiled.frequencyStepHz;
