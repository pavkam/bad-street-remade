import compiled from './compiled-score.js';

export interface Vibrato {
  readonly stepHz: number;
  readonly halfCycleSteps: number;
  readonly stepped: boolean;
}

export interface ScoreInstrument {
  readonly transpose: number;
  readonly gateOpen: boolean;
  readonly sustainTicks: number;
  readonly glideHz: number | null;
  readonly vibrato: Vibrato | null;
}

export type ScoreEvent =
  | { readonly kind: 'instrument'; readonly instrument: number }
  | { readonly kind: 'hold'; readonly steps: number; readonly legato: boolean }
  | {
      readonly kind: 'tone';
      readonly name: string;
      readonly frequencyHz: number;
      readonly octave: number;
      readonly steps: number;
      readonly legato: boolean;
    };

export interface ScorePart {
  readonly bars: readonly string[];
  readonly loopFrom: number | null;
}

export interface SoundCue {
  readonly name: string;
  readonly phrases: Readonly<Record<string, readonly ScoreEvent[]>>;
  readonly parts: readonly ScorePart[];
}

export const SOUND_CUES = compiled.cues;
