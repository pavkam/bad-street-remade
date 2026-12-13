import compiled from './compiled-score.js';

/** Build-time score records shared by the sequencer and saved playback positions. */
export type SoundCommand =
  | { readonly kind: 'stop' }
  | { readonly kind: 'playPattern'; readonly pattern: number }
  | { readonly kind: 'jump'; readonly cursor: number }
  | { readonly kind: 'repeat'; readonly cursor: number; readonly count: number };
export type PatternEvent =
  | { readonly kind: 'instrument'; readonly instrument: number }
  | {
      readonly kind: 'note';
      readonly note: number;
      readonly octave: number;
      readonly duration: number;
      readonly articulation: number;
    };
export interface SoundSequenceDefinition {
  readonly tracks: readonly (readonly SoundCommand[])[];
  readonly patterns: readonly (readonly PatternEvent[])[];
}

export const SOUND_SEQUENCES: readonly SoundSequenceDefinition[] = compiled.sequences;
export const NOTE_PATTERNS: readonly (readonly PatternEvent[])[] = SOUND_SEQUENCES.flatMap(
  (cue) => cue.patterns,
);
export const SOUND_TRACKS: readonly (readonly SoundCommand[])[] = SOUND_SEQUENCES.flatMap(
  (cue) => cue.tracks,
);
