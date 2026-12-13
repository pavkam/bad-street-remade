/** Soundtrack commands and note patterns, indexed as musical records rather than bytes. */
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
const notePattern0: readonly PatternEvent[] = [
  { kind: 'instrument', instrument: 34 },
  { kind: 'note', note: 1, octave: 2, duration: 11, articulation: 0 },
  { kind: 'note', note: 5, octave: 2, duration: 11, articulation: 0 },
  { kind: 'note', note: 8, octave: 2, duration: 11, articulation: 0 },
  { kind: 'note', note: 10, octave: 2, duration: 12, articulation: 0 },
  { kind: 'note', note: 10, octave: 2, duration: 14, articulation: 0 },
  { kind: 'note', note: 11, octave: 2, duration: 11, articulation: 0 },
  { kind: 'note', note: 10, octave: 2, duration: 11, articulation: 0 },
  { kind: 'note', note: 8, octave: 2, duration: 11, articulation: 0 },
  { kind: 'note', note: 5, octave: 2, duration: 11, articulation: 0 },
];
const notePattern1: readonly PatternEvent[] = [
  { kind: 'note', note: 6, octave: 2, duration: 11, articulation: 0 },
  { kind: 'note', note: 10, octave: 2, duration: 11, articulation: 0 },
  { kind: 'note', note: 1, octave: 3, duration: 11, articulation: 0 },
  { kind: 'note', note: 3, octave: 3, duration: 12, articulation: 0 },
  { kind: 'note', note: 3, octave: 3, duration: 14, articulation: 0 },
  { kind: 'note', note: 4, octave: 3, duration: 11, articulation: 0 },
  { kind: 'note', note: 3, octave: 3, duration: 11, articulation: 0 },
  { kind: 'note', note: 1, octave: 3, duration: 11, articulation: 0 },
  { kind: 'note', note: 10, octave: 2, duration: 11, articulation: 0 },
];
const notePattern2: readonly PatternEvent[] = [
  { kind: 'note', note: 8, octave: 2, duration: 11, articulation: 0 },
  { kind: 'note', note: 12, octave: 2, duration: 11, articulation: 0 },
  { kind: 'note', note: 3, octave: 3, duration: 11, articulation: 0 },
  { kind: 'note', note: 5, octave: 3, duration: 12, articulation: 0 },
  { kind: 'note', note: 5, octave: 3, duration: 14, articulation: 0 },
  { kind: 'note', note: 6, octave: 2, duration: 11, articulation: 0 },
  { kind: 'note', note: 10, octave: 2, duration: 11, articulation: 0 },
  { kind: 'note', note: 1, octave: 3, duration: 11, articulation: 0 },
  { kind: 'note', note: 3, octave: 3, duration: 12, articulation: 0 },
  { kind: 'note', note: 3, octave: 3, duration: 14, articulation: 0 },
  { kind: 'note', note: 1, octave: 2, duration: 11, articulation: 0 },
  { kind: 'note', note: 5, octave: 2, duration: 11, articulation: 0 },
  { kind: 'note', note: 8, octave: 2, duration: 11, articulation: 0 },
  { kind: 'note', note: 10, octave: 2, duration: 12, articulation: 0 },
  { kind: 'note', note: 10, octave: 2, duration: 14, articulation: 0 },
  { kind: 'note', note: 8, octave: 2, duration: 11, articulation: 0 },
  { kind: 'note', note: 6, octave: 2, duration: 11, articulation: 0 },
  { kind: 'note', note: 5, octave: 2, duration: 11, articulation: 0 },
  { kind: 'note', note: 3, octave: 2, duration: 12, articulation: 0 },
  { kind: 'note', note: 3, octave: 2, duration: 14, articulation: 0 },
];
const notePattern3: readonly PatternEvent[] = [
  { kind: 'instrument', instrument: 35 },
  { kind: 'note', note: 1, octave: 4, duration: 11, articulation: 0 },
  { kind: 'note', note: 0, octave: 4, duration: 5, articulation: 0 },
  { kind: 'note', note: 1, octave: 4, duration: 11, articulation: 0 },
  { kind: 'note', note: 0, octave: 4, duration: 10, articulation: 0 },
  { kind: 'note', note: 1, octave: 4, duration: 3, articulation: 64 },
  { kind: 'note', note: 1, octave: 4, duration: 11, articulation: 0 },
];
const notePattern4: readonly PatternEvent[] = [
  { kind: 'note', note: 3, octave: 4, duration: 11, articulation: 0 },
  { kind: 'note', note: 0, octave: 4, duration: 5, articulation: 0 },
  { kind: 'note', note: 1, octave: 4, duration: 11, articulation: 0 },
  { kind: 'note', note: 0, octave: 4, duration: 10, articulation: 0 },
  { kind: 'note', note: 1, octave: 4, duration: 3, articulation: 64 },
  { kind: 'note', note: 1, octave: 4, duration: 11, articulation: 0 },
  { kind: 'note', note: 1, octave: 4, duration: 1, articulation: 0 },
  { kind: 'note', note: 0, octave: 4, duration: 15, articulation: 0 },
  { kind: 'note', note: 1, octave: 4, duration: 10, articulation: 0 },
  { kind: 'note', note: 8, octave: 3, duration: 10, articulation: 0 },
  { kind: 'note', note: 11, octave: 3, duration: 10, articulation: 0 },
  { kind: 'note', note: 1, octave: 4, duration: 10, articulation: 0 },
  { kind: 'note', note: 0, octave: 4, duration: 10, articulation: 0 },
  { kind: 'note', note: 1, octave: 4, duration: 10, articulation: 0 },
  { kind: 'note', note: 8, octave: 3, duration: 11, articulation: 0 },
  { kind: 'note', note: 0, octave: 3, duration: 10, articulation: 0 },
  { kind: 'note', note: 8, octave: 3, duration: 3, articulation: 64 },
  { kind: 'note', note: 8, octave: 3, duration: 11, articulation: 0 },
];
const notePattern5: readonly PatternEvent[] = [
  { kind: 'instrument', instrument: 36 },
  { kind: 'note', note: 5, octave: 4, duration: 11, articulation: 0 },
  { kind: 'note', note: 0, octave: 4, duration: 5, articulation: 0 },
  { kind: 'note', note: 5, octave: 4, duration: 11, articulation: 0 },
  { kind: 'note', note: 0, octave: 4, duration: 10, articulation: 0 },
  { kind: 'note', note: 5, octave: 4, duration: 3, articulation: 64 },
  { kind: 'note', note: 5, octave: 4, duration: 11, articulation: 0 },
];
const notePattern6: readonly PatternEvent[] = [
  { kind: 'note', note: 6, octave: 4, duration: 11, articulation: 0 },
  { kind: 'note', note: 0, octave: 4, duration: 5, articulation: 0 },
  { kind: 'note', note: 6, octave: 4, duration: 11, articulation: 0 },
  { kind: 'note', note: 0, octave: 4, duration: 10, articulation: 0 },
  { kind: 'note', note: 6, octave: 4, duration: 3, articulation: 64 },
  { kind: 'note', note: 6, octave: 4, duration: 11, articulation: 0 },
];
const notePattern7: readonly PatternEvent[] = [
  { kind: 'note', note: 8, octave: 4, duration: 11, articulation: 0 },
  { kind: 'note', note: 0, octave: 4, duration: 5, articulation: 0 },
  { kind: 'note', note: 6, octave: 4, duration: 11, articulation: 0 },
  { kind: 'note', note: 0, octave: 4, duration: 10, articulation: 0 },
  { kind: 'note', note: 6, octave: 4, duration: 3, articulation: 64 },
  { kind: 'note', note: 6, octave: 4, duration: 11, articulation: 0 },
  { kind: 'note', note: 5, octave: 4, duration: 11, articulation: 0 },
  { kind: 'note', note: 0, octave: 4, duration: 5, articulation: 0 },
  { kind: 'note', note: 3, octave: 4, duration: 11, articulation: 0 },
  { kind: 'note', note: 0, octave: 4, duration: 10, articulation: 0 },
  { kind: 'note', note: 3, octave: 4, duration: 3, articulation: 64 },
  { kind: 'note', note: 3, octave: 4, duration: 11, articulation: 0 },
];
const notePattern8: readonly PatternEvent[] = [
  { kind: 'instrument', instrument: 37 },
  { kind: 'note', note: 11, octave: 4, duration: 10, articulation: 64 },
  { kind: 'note', note: 1, octave: 5, duration: 10, articulation: 0 },
  { kind: 'note', note: 1, octave: 5, duration: 15, articulation: 0 },
  { kind: 'note', note: 1, octave: 5, duration: 15, articulation: 0 },
  { kind: 'note', note: 1, octave: 5, duration: 10, articulation: 0 },
  { kind: 'note', note: 1, octave: 5, duration: 10, articulation: 0 },
];
const notePattern9: readonly PatternEvent[] = [
  { kind: 'note', note: 8, octave: 4, duration: 10, articulation: 0 },
  { kind: 'note', note: 11, octave: 4, duration: 10, articulation: 0 },
  { kind: 'note', note: 1, octave: 4, duration: 5, articulation: 0 },
  { kind: 'note', note: 0, octave: 4, duration: 3, articulation: 0 },
  { kind: 'note', note: 11, octave: 4, duration: 10, articulation: 64 },
  { kind: 'note', note: 1, octave: 5, duration: 10, articulation: 0 },
  { kind: 'note', note: 1, octave: 5, duration: 10, articulation: 0 },
  { kind: 'note', note: 1, octave: 5, duration: 10, articulation: 0 },
  { kind: 'note', note: 7, octave: 4, duration: 10, articulation: 64 },
  { kind: 'note', note: 8, octave: 4, duration: 10, articulation: 0 },
  { kind: 'note', note: 6, octave: 4, duration: 10, articulation: 0 },
  { kind: 'note', note: 4, octave: 4, duration: 10, articulation: 0 },
  { kind: 'note', note: 1, octave: 4, duration: 5, articulation: 0 },
  { kind: 'note', note: 11, octave: 4, duration: 10, articulation: 64 },
  { kind: 'note', note: 1, octave: 5, duration: 10, articulation: 0 },
  { kind: 'note', note: 1, octave: 5, duration: 10, articulation: 0 },
  { kind: 'note', note: 1, octave: 5, duration: 10, articulation: 0 },
  { kind: 'note', note: 8, octave: 4, duration: 10, articulation: 0 },
  { kind: 'note', note: 6, octave: 5, duration: 10, articulation: 64 },
  { kind: 'note', note: 8, octave: 5, duration: 10, articulation: 64 },
  { kind: 'note', note: 6, octave: 5, duration: 10, articulation: 0 },
  { kind: 'note', note: 4, octave: 5, duration: 10, articulation: 0 },
  { kind: 'note', note: 6, octave: 5, duration: 10, articulation: 0 },
  { kind: 'note', note: 4, octave: 5, duration: 10, articulation: 0 },
  { kind: 'note', note: 1, octave: 5, duration: 5, articulation: 0 },
  { kind: 'note', note: 6, octave: 5, duration: 11, articulation: 64 },
  { kind: 'note', note: 4, octave: 5, duration: 11, articulation: 0 },
  { kind: 'note', note: 11, octave: 4, duration: 14, articulation: 0 },
  { kind: 'note', note: 12, octave: 4, duration: 14, articulation: 0 },
  { kind: 'note', note: 1, octave: 5, duration: 1, articulation: 0 },
  { kind: 'note', note: 8, octave: 4, duration: 11, articulation: 0 },
  { kind: 'note', note: 7, octave: 4, duration: 11, articulation: 0 },
  { kind: 'note', note: 6, octave: 4, duration: 11, articulation: 0 },
  { kind: 'note', note: 4, octave: 4, duration: 11, articulation: 0 },
  { kind: 'note', note: 12, octave: 3, duration: 15, articulation: 64 },
  { kind: 'note', note: 8, octave: 3, duration: 3, articulation: 0 },
  { kind: 'note', note: 0, octave: 3, duration: 15, articulation: 0 },
  { kind: 'note', note: 1, octave: 5, duration: 10, articulation: 64 },
  { kind: 'note', note: 3, octave: 5, duration: 10, articulation: 0 },
  { kind: 'note', note: 3, octave: 5, duration: 15, articulation: 0 },
  { kind: 'note', note: 3, octave: 5, duration: 15, articulation: 0 },
  { kind: 'note', note: 3, octave: 5, duration: 10, articulation: 0 },
  { kind: 'note', note: 3, octave: 5, duration: 10, articulation: 0 },
  { kind: 'note', note: 3, octave: 5, duration: 10, articulation: 0 },
  { kind: 'note', note: 1, octave: 5, duration: 10, articulation: 0 },
];
const notePattern10: readonly PatternEvent[] = [
  { kind: 'note', note: 1, octave: 5, duration: 10, articulation: 0 },
  { kind: 'note', note: 11, octave: 4, duration: 11, articulation: 0 },
  { kind: 'note', note: 1, octave: 3, duration: 1, articulation: 0 },
  { kind: 'note', note: 0, octave: 3, duration: 15, articulation: 0 },
  { kind: 'note', note: 1, octave: 3, duration: 10, articulation: 0 },
  { kind: 'note', note: 8, octave: 2, duration: 10, articulation: 0 },
  { kind: 'note', note: 11, octave: 2, duration: 10, articulation: 0 },
  { kind: 'note', note: 1, octave: 3, duration: 10, articulation: 0 },
  { kind: 'note', note: 0, octave: 3, duration: 10, articulation: 0 },
  { kind: 'note', note: 1, octave: 3, duration: 10, articulation: 0 },
  { kind: 'note', note: 11, octave: 4, duration: 10, articulation: 0 },
  { kind: 'note', note: 8, octave: 4, duration: 10, articulation: 0 },
  { kind: 'note', note: 7, octave: 4, duration: 10, articulation: 0 },
  { kind: 'note', note: 6, octave: 4, duration: 10, articulation: 0 },
  { kind: 'note', note: 12, octave: 4, duration: 10, articulation: 0 },
  { kind: 'note', note: 8, octave: 4, duration: 10, articulation: 0 },
  { kind: 'note', note: 6, octave: 4, duration: 10, articulation: 0 },
  { kind: 'note', note: 3, octave: 4, duration: 10, articulation: 0 },
];
const notePattern11: readonly PatternEvent[] = [
  { kind: 'note', note: 1, octave: 2, duration: 10, articulation: 0 },
  { kind: 'note', note: 1, octave: 2, duration: 10, articulation: 0 },
  { kind: 'note', note: 4, octave: 2, duration: 10, articulation: 0 },
  { kind: 'note', note: 4, octave: 2, duration: 10, articulation: 0 },
  { kind: 'note', note: 6, octave: 2, duration: 10, articulation: 0 },
  { kind: 'note', note: 6, octave: 2, duration: 10, articulation: 0 },
  { kind: 'note', note: 4, octave: 2, duration: 10, articulation: 0 },
  { kind: 'note', note: 4, octave: 2, duration: 10, articulation: 0 },
  { kind: 'note', note: 1, octave: 2, duration: 10, articulation: 0 },
  { kind: 'note', note: 1, octave: 2, duration: 10, articulation: 0 },
  { kind: 'note', note: 4, octave: 2, duration: 10, articulation: 0 },
  { kind: 'note', note: 4, octave: 2, duration: 10, articulation: 0 },
  { kind: 'note', note: 6, octave: 2, duration: 10, articulation: 0 },
  { kind: 'note', note: 6, octave: 2, duration: 10, articulation: 0 },
  { kind: 'note', note: 4, octave: 2, duration: 10, articulation: 0 },
  { kind: 'note', note: 4, octave: 2, duration: 10, articulation: 0 },
];
const notePattern12: readonly PatternEvent[] = [
  { kind: 'note', note: 6, octave: 2, duration: 10, articulation: 0 },
  { kind: 'note', note: 6, octave: 2, duration: 10, articulation: 0 },
  { kind: 'note', note: 9, octave: 2, duration: 10, articulation: 0 },
  { kind: 'note', note: 9, octave: 2, duration: 10, articulation: 0 },
  { kind: 'note', note: 11, octave: 2, duration: 10, articulation: 0 },
  { kind: 'note', note: 11, octave: 2, duration: 10, articulation: 0 },
  { kind: 'note', note: 9, octave: 2, duration: 10, articulation: 0 },
  { kind: 'note', note: 9, octave: 2, duration: 10, articulation: 0 },
];
const notePattern13: readonly PatternEvent[] = [
  { kind: 'note', note: 8, octave: 2, duration: 10, articulation: 0 },
  { kind: 'note', note: 8, octave: 2, duration: 10, articulation: 0 },
  { kind: 'note', note: 11, octave: 2, duration: 10, articulation: 0 },
  { kind: 'note', note: 11, octave: 2, duration: 10, articulation: 0 },
  { kind: 'note', note: 1, octave: 3, duration: 10, articulation: 0 },
  { kind: 'note', note: 1, octave: 3, duration: 10, articulation: 0 },
  { kind: 'note', note: 11, octave: 2, duration: 10, articulation: 0 },
  { kind: 'note', note: 11, octave: 2, duration: 10, articulation: 0 },
  { kind: 'note', note: 6, octave: 2, duration: 10, articulation: 0 },
  { kind: 'note', note: 6, octave: 2, duration: 10, articulation: 0 },
  { kind: 'note', note: 9, octave: 2, duration: 10, articulation: 0 },
  { kind: 'note', note: 9, octave: 2, duration: 10, articulation: 0 },
  { kind: 'note', note: 11, octave: 2, duration: 10, articulation: 0 },
  { kind: 'note', note: 11, octave: 2, duration: 10, articulation: 0 },
  { kind: 'note', note: 9, octave: 2, duration: 10, articulation: 0 },
  { kind: 'note', note: 9, octave: 2, duration: 10, articulation: 0 },
  { kind: 'note', note: 1, octave: 2, duration: 10, articulation: 0 },
  { kind: 'note', note: 1, octave: 2, duration: 10, articulation: 0 },
  { kind: 'note', note: 4, octave: 2, duration: 10, articulation: 0 },
  { kind: 'note', note: 4, octave: 2, duration: 10, articulation: 0 },
  { kind: 'note', note: 6, octave: 2, duration: 10, articulation: 0 },
  { kind: 'note', note: 6, octave: 2, duration: 10, articulation: 0 },
  { kind: 'note', note: 4, octave: 2, duration: 10, articulation: 0 },
  { kind: 'note', note: 4, octave: 2, duration: 10, articulation: 0 },
  { kind: 'note', note: 8, octave: 2, duration: 10, articulation: 0 },
  { kind: 'note', note: 8, octave: 2, duration: 10, articulation: 0 },
  { kind: 'note', note: 11, octave: 2, duration: 10, articulation: 0 },
  { kind: 'note', note: 11, octave: 2, duration: 10, articulation: 0 },
  { kind: 'note', note: 1, octave: 3, duration: 10, articulation: 0 },
  { kind: 'note', note: 1, octave: 3, duration: 10, articulation: 0 },
  { kind: 'note', note: 11, octave: 2, duration: 10, articulation: 0 },
  { kind: 'note', note: 11, octave: 2, duration: 10, articulation: 0 },
];
const notePattern14: readonly PatternEvent[] = [
  { kind: 'instrument', instrument: 36 },
  { kind: 'note', note: 4, octave: 4, duration: 11, articulation: 0 },
  { kind: 'note', note: 0, octave: 4, duration: 5, articulation: 0 },
  { kind: 'note', note: 4, octave: 4, duration: 11, articulation: 0 },
  { kind: 'note', note: 0, octave: 4, duration: 10, articulation: 0 },
  { kind: 'note', note: 4, octave: 4, duration: 3, articulation: 64 },
  { kind: 'note', note: 4, octave: 4, duration: 11, articulation: 0 },
];
const notePattern15: readonly PatternEvent[] = [
  { kind: 'note', note: 8, octave: 4, duration: 11, articulation: 0 },
  { kind: 'note', note: 0, octave: 4, duration: 5, articulation: 0 },
  { kind: 'note', note: 6, octave: 4, duration: 11, articulation: 0 },
  { kind: 'note', note: 0, octave: 4, duration: 10, articulation: 0 },
  { kind: 'note', note: 6, octave: 4, duration: 3, articulation: 64 },
  { kind: 'note', note: 6, octave: 4, duration: 11, articulation: 0 },
  { kind: 'note', note: 4, octave: 4, duration: 11, articulation: 0 },
  { kind: 'note', note: 0, octave: 4, duration: 5, articulation: 0 },
  { kind: 'note', note: 3, octave: 4, duration: 11, articulation: 0 },
  { kind: 'note', note: 0, octave: 4, duration: 10, articulation: 0 },
  { kind: 'note', note: 3, octave: 4, duration: 3, articulation: 64 },
  { kind: 'note', note: 3, octave: 4, duration: 11, articulation: 0 },
];
const notePattern16: readonly PatternEvent[] = [
  { kind: 'instrument', instrument: 8 },
  { kind: 'note', note: 1, octave: 2, duration: 7, articulation: 64 },
  { kind: 'note', note: 1, octave: 2, duration: 11, articulation: 0 },
];
const notePattern17: readonly PatternEvent[] = [
  { kind: 'instrument', instrument: 9 },
  { kind: 'note', note: 8, octave: 4, duration: 7, articulation: 64 },
  { kind: 'note', note: 8, octave: 4, duration: 11, articulation: 0 },
];
const notePattern18: readonly PatternEvent[] = [
  { kind: 'instrument', instrument: 10 },
  { kind: 'note', note: 1, octave: 6, duration: 7, articulation: 64 },
  { kind: 'note', note: 1, octave: 6, duration: 11, articulation: 0 },
];
const notePattern19: readonly PatternEvent[] = [{ kind: 'instrument', instrument: 12 }];
const notePattern20: readonly PatternEvent[] = [
  { kind: 'note', note: 8, octave: 5, duration: 0, articulation: 0 },
  { kind: 'note', note: 8, octave: 5, duration: 15, articulation: 64 },
  { kind: 'note', note: 8, octave: 4, duration: 15, articulation: 0 },
  { kind: 'note', note: 8, octave: 5, duration: 15, articulation: 64 },
  { kind: 'note', note: 8, octave: 4, duration: 0, articulation: 0 },
  { kind: 'note', note: 8, octave: 5, duration: 15, articulation: 64 },
  { kind: 'note', note: 8, octave: 4, duration: 0, articulation: 0 },
];
const notePattern21: readonly PatternEvent[] = [
  { kind: 'instrument', instrument: 24 },
  { kind: 'note', note: 6, octave: 5, duration: 14, articulation: 64 },
  { kind: 'note', note: 6, octave: 2, duration: 11, articulation: 64 },
  { kind: 'instrument', instrument: 14 },
  { kind: 'note', note: 6, octave: 2, duration: 11, articulation: 0 },
];
const notePattern22: readonly PatternEvent[] = [
  { kind: 'instrument', instrument: 24 },
  { kind: 'note', note: 3, octave: 5, duration: 14, articulation: 64 },
  { kind: 'note', note: 3, octave: 2, duration: 11, articulation: 64 },
  { kind: 'instrument', instrument: 14 },
  { kind: 'note', note: 3, octave: 2, duration: 11, articulation: 0 },
];
const notePattern23: readonly PatternEvent[] = [
  { kind: 'instrument', instrument: 21 },
  { kind: 'note', note: 1, octave: 0, duration: 10, articulation: 0 },
  { kind: 'note', note: 0, octave: 0, duration: 15, articulation: 0 },
];
const notePattern24: readonly PatternEvent[] = [
  { kind: 'instrument', instrument: 23 },
  { kind: 'note', note: 8, octave: 4, duration: 10, articulation: 0 },
  { kind: 'note', note: 0, octave: 4, duration: 15, articulation: 0 },
];
const notePattern25: readonly PatternEvent[] = [
  { kind: 'instrument', instrument: 22 },
  { kind: 'note', note: 1, octave: 6, duration: 10, articulation: 0 },
  { kind: 'note', note: 0, octave: 6, duration: 15, articulation: 0 },
];
const notePattern26: readonly PatternEvent[] = [{ kind: 'instrument', instrument: 3 }];
const notePattern27: readonly PatternEvent[] = [
  { kind: 'note', note: 1, octave: 4, duration: 8, articulation: 0 },
];
const notePattern28: readonly PatternEvent[] = [
  { kind: 'note', note: 8, octave: 2, duration: 8, articulation: 0 },
];
const notePattern29: readonly PatternEvent[] = [
  { kind: 'instrument', instrument: 0 },
  { kind: 'note', note: 10, octave: 3, duration: 5, articulation: 0 },
  { kind: 'note', note: 0, octave: 3, duration: 3, articulation: 0 },
];
const notePattern30: readonly PatternEvent[] = [
  { kind: 'instrument', instrument: 1 },
  { kind: 'note', note: 8, octave: 4, duration: 5, articulation: 0 },
  { kind: 'note', note: 0, octave: 4, duration: 3, articulation: 0 },
];
const notePattern31: readonly PatternEvent[] = [
  { kind: 'instrument', instrument: 7 },
  { kind: 'note', note: 3, octave: 4, duration: 14, articulation: 64 },
  { kind: 'note', note: 8, octave: 6, duration: 6, articulation: 0 },
];
const notePattern32: readonly PatternEvent[] = [
  { kind: 'instrument', instrument: 6 },
  { kind: 'note', note: 8, octave: 6, duration: 0, articulation: 64 },
  { kind: 'note', note: 8, octave: 5, duration: 2, articulation: 0 },
  { kind: 'note', note: 0, octave: 5, duration: 1, articulation: 0 },
];
const notePattern33: readonly PatternEvent[] = [
  { kind: 'instrument', instrument: 8 },
  { kind: 'note', note: 1, octave: 2, duration: 7, articulation: 64 },
  { kind: 'note', note: 1, octave: 2, duration: 7, articulation: 0 },
];
const notePattern34: readonly PatternEvent[] = [
  { kind: 'instrument', instrument: 9 },
  { kind: 'note', note: 8, octave: 4, duration: 7, articulation: 64 },
  { kind: 'note', note: 8, octave: 4, duration: 7, articulation: 0 },
];
const notePattern35: readonly PatternEvent[] = [
  { kind: 'instrument', instrument: 10 },
  { kind: 'note', note: 1, octave: 6, duration: 7, articulation: 64 },
  { kind: 'note', note: 1, octave: 6, duration: 7, articulation: 0 },
];
const notePattern36: readonly PatternEvent[] = [
  { kind: 'instrument', instrument: 17 },
  { kind: 'note', note: 1, octave: 0, duration: 5, articulation: 0 },
];
const notePattern37: readonly PatternEvent[] = [
  { kind: 'instrument', instrument: 18 },
  { kind: 'note', note: 8, octave: 4, duration: 5, articulation: 0 },
];
const notePattern38: readonly PatternEvent[] = [
  { kind: 'instrument', instrument: 19 },
  { kind: 'note', note: 1, octave: 6, duration: 5, articulation: 0 },
];
const notePattern39: readonly PatternEvent[] = [
  { kind: 'instrument', instrument: 17 },
  { kind: 'note', note: 1, octave: 0, duration: 3, articulation: 0 },
];
const notePattern40: readonly PatternEvent[] = [
  { kind: 'instrument', instrument: 20 },
  { kind: 'note', note: 8, octave: 4, duration: 3, articulation: 0 },
];
const notePattern41: readonly PatternEvent[] = [
  { kind: 'instrument', instrument: 19 },
  { kind: 'note', note: 1, octave: 6, duration: 3, articulation: 0 },
];
const notePattern42: readonly PatternEvent[] = [
  { kind: 'instrument', instrument: 5 },
  { kind: 'note', note: 8, octave: 5, duration: 0, articulation: 0 },
  { kind: 'note', note: 0, octave: 5, duration: 3, articulation: 0 },
  { kind: 'note', note: 0, octave: 5, duration: 15, articulation: 0 },
];
const notePattern43: readonly PatternEvent[] = [
  { kind: 'instrument', instrument: 11 },
  { kind: 'note', note: 11, octave: 3, duration: 15, articulation: 64 },
  { kind: 'note', note: 11, octave: 4, duration: 0, articulation: 64 },
  { kind: 'note', note: 11, octave: 3, duration: 0, articulation: 64 },
  { kind: 'note', note: 0, octave: 3, duration: 2, articulation: 0 },
];
const notePattern44: readonly PatternEvent[] = [
  { kind: 'instrument', instrument: 2 },
  { kind: 'note', note: 3, octave: 4, duration: 14, articulation: 64 },
  { kind: 'note', note: 8, octave: 5, duration: 6, articulation: 0 },
];
const notePattern45: readonly PatternEvent[] = [
  { kind: 'instrument', instrument: 3 },
  { kind: 'note', note: 3, octave: 4, duration: 14, articulation: 64 },
  { kind: 'note', note: 8, octave: 5, duration: 6, articulation: 0 },
];
const notePattern46: readonly PatternEvent[] = [
  { kind: 'instrument', instrument: 4 },
  { kind: 'note', note: 3, octave: 4, duration: 14, articulation: 64 },
  { kind: 'note', note: 8, octave: 5, duration: 6, articulation: 0 },
];
const notePattern47: readonly PatternEvent[] = [
  { kind: 'instrument', instrument: 0 },
  { kind: 'note', note: 8, octave: 3, duration: 5, articulation: 0 },
];
const notePattern48: readonly PatternEvent[] = [
  { kind: 'instrument', instrument: 1 },
  { kind: 'note', note: 6, octave: 3, duration: 5, articulation: 0 },
];
const notePattern49: readonly PatternEvent[] = [
  { kind: 'instrument', instrument: 6 },
  { kind: 'note', note: 8, octave: 2, duration: 15, articulation: 64 },
  { kind: 'note', note: 8, octave: 6, duration: 15, articulation: 64 },
  { kind: 'note', note: 8, octave: 2, duration: 3, articulation: 0 },
];
const notePattern50: readonly PatternEvent[] = [
  { kind: 'instrument', instrument: 26 },
  { kind: 'note', note: 0, octave: 0, duration: 0, articulation: 0 },
  { kind: 'note', note: 1, octave: 0, duration: 5, articulation: 0 },
  { kind: 'note', note: 0, octave: 0, duration: 3, articulation: 0 },
];
const notePattern51: readonly PatternEvent[] = [
  { kind: 'instrument', instrument: 27 },
  { kind: 'note', note: 3, octave: 4, duration: 14, articulation: 64 },
  { kind: 'note', note: 10, octave: 3, duration: 5, articulation: 0 },
];
const notePattern52: readonly PatternEvent[] = [
  { kind: 'instrument', instrument: 27 },
  { kind: 'note', note: 6, octave: 4, duration: 14, articulation: 64 },
  { kind: 'note', note: 2, octave: 4, duration: 5, articulation: 0 },
];
const notePattern53: readonly PatternEvent[] = [
  { kind: 'instrument', instrument: 5 },
  { kind: 'note', note: 8, octave: 6, duration: 15, articulation: 64 },
  { kind: 'note', note: 8, octave: 2, duration: 11, articulation: 0 },
];
const notePattern54: readonly PatternEvent[] = [
  { kind: 'instrument', instrument: 6 },
  { kind: 'note', note: 8, octave: 6, duration: 0, articulation: 64 },
  { kind: 'note', note: 8, octave: 5, duration: 2, articulation: 0 },
  { kind: 'note', note: 0, octave: 5, duration: 3, articulation: 0 },
];
const notePattern55: readonly PatternEvent[] = [
  { kind: 'instrument', instrument: 11 },
  { kind: 'note', note: 11, octave: 3, duration: 15, articulation: 64 },
  { kind: 'note', note: 11, octave: 4, duration: 0, articulation: 64 },
  { kind: 'note', note: 11, octave: 3, duration: 0, articulation: 64 },
  { kind: 'note', note: 0, octave: 3, duration: 3, articulation: 0 },
];
const notePattern56: readonly PatternEvent[] = [
  { kind: 'instrument', instrument: 1 },
  { kind: 'note', note: 1, octave: 1, duration: 5, articulation: 0 },
];
const notePattern57: readonly PatternEvent[] = [
  { kind: 'instrument', instrument: 15 },
  { kind: 'note', note: 1, octave: 3, duration: 5, articulation: 0 },
];
const notePattern58: readonly PatternEvent[] = [
  { kind: 'note', note: 8, octave: 4, duration: 15, articulation: 0 },
  { kind: 'instrument', instrument: 16 },
  { kind: 'note', note: 8, octave: 4, duration: 15, articulation: 64 },
  { kind: 'note', note: 8, octave: 5, duration: 1, articulation: 64 },
  { kind: 'note', note: 8, octave: 3, duration: 7, articulation: 0 },
];
const notePattern59: readonly PatternEvent[] = [
  { kind: 'instrument', instrument: 25 },
  { kind: 'note', note: 8, octave: 4, duration: 15, articulation: 64 },
  { kind: 'note', note: 8, octave: 5, duration: 1, articulation: 64 },
  { kind: 'note', note: 8, octave: 3, duration: 7, articulation: 0 },
];
const notePattern60: readonly PatternEvent[] = [
  { kind: 'instrument', instrument: 16 },
  { kind: 'note', note: 8, octave: 4, duration: 5, articulation: 0 },
];
const notePattern61: readonly PatternEvent[] = [{ kind: 'instrument', instrument: 12 }];
const notePattern62: readonly PatternEvent[] = [
  { kind: 'note', note: 8, octave: 5, duration: 15, articulation: 0 },
];
const notePattern63: readonly PatternEvent[] = [{ kind: 'instrument', instrument: 13 }];
const notePattern64: readonly PatternEvent[] = [
  { kind: 'note', note: 8, octave: 5, duration: 15, articulation: 0 },
  { kind: 'note', note: 0, octave: 5, duration: 0, articulation: 0 },
  { kind: 'note', note: 6, octave: 4, duration: 15, articulation: 0 },
  { kind: 'note', note: 0, octave: 4, duration: 15, articulation: 0 },
  { kind: 'note', note: 6, octave: 2, duration: 15, articulation: 0 },
  { kind: 'note', note: 1, octave: 5, duration: 15, articulation: 0 },
  { kind: 'note', note: 0, octave: 5, duration: 14, articulation: 0 },
];
const notePattern65: readonly PatternEvent[] = [
  { kind: 'instrument', instrument: 14 },
  { kind: 'note', note: 1, octave: 0, duration: 14, articulation: 64 },
];
const notePattern66: readonly PatternEvent[] = [
  { kind: 'note', note: 8, octave: 3, duration: 7, articulation: 64 },
];
const notePattern67: readonly PatternEvent[] = [
  { kind: 'instrument', instrument: 33 },
  { kind: 'note', note: 8, octave: 4, duration: 7, articulation: 64 },
  { kind: 'note', note: 8, octave: 4, duration: 7, articulation: 0 },
];
const notePattern68: readonly PatternEvent[] = [
  { kind: 'instrument', instrument: 33 },
  { kind: 'note', note: 8, octave: 5, duration: 7, articulation: 64 },
  { kind: 'note', note: 8, octave: 5, duration: 7, articulation: 0 },
];
const notePattern69: readonly PatternEvent[] = [
  { kind: 'instrument', instrument: 32 },
  { kind: 'note', note: 8, octave: 4, duration: 7, articulation: 64 },
  { kind: 'note', note: 8, octave: 4, duration: 7, articulation: 0 },
];
const notePattern70: readonly PatternEvent[] = [
  { kind: 'instrument', instrument: 28 },
  { kind: 'note', note: 1, octave: 2, duration: 14, articulation: 64 },
  { kind: 'note', note: 8, octave: 4, duration: 4, articulation: 0 },
  { kind: 'instrument', instrument: 29 },
  { kind: 'note', note: 1, octave: 3, duration: 14, articulation: 64 },
  { kind: 'note', note: 12, octave: 4, duration: 7, articulation: 64 },
  { kind: 'note', note: 12, octave: 4, duration: 7, articulation: 0 },
];
const notePattern71: readonly PatternEvent[] = [
  { kind: 'instrument', instrument: 30 },
  { kind: 'note', note: 3, octave: 2, duration: 14, articulation: 64 },
  { kind: 'note', note: 10, octave: 4, duration: 4, articulation: 0 },
  { kind: 'instrument', instrument: 29 },
  { kind: 'note', note: 1, octave: 3, duration: 14, articulation: 64 },
  { kind: 'note', note: 12, octave: 4, duration: 7, articulation: 64 },
  { kind: 'note', note: 12, octave: 4, duration: 7, articulation: 0 },
];
const notePattern72: readonly PatternEvent[] = [
  { kind: 'note', note: 0, octave: 4, duration: 14, articulation: 0 },
  { kind: 'note', note: 0, octave: 4, duration: 4, articulation: 0 },
  { kind: 'instrument', instrument: 31 },
  { kind: 'note', note: 9, octave: 5, duration: 14, articulation: 64 },
  { kind: 'note', note: 12, octave: 6, duration: 8, articulation: 0 },
  { kind: 'note', note: 0, octave: 6, duration: 5, articulation: 0 },
];
const notePattern73: readonly PatternEvent[] = [
  { kind: 'note', note: 0, octave: 0, duration: 14, articulation: 0 },
  { kind: 'instrument', instrument: 38 },
  { kind: 'note', note: 4, octave: 5, duration: 3, articulation: 0 },
  { kind: 'note', note: 0, octave: 5, duration: 10, articulation: 0 },
  { kind: 'note', note: 3, octave: 5, duration: 3, articulation: 0 },
  { kind: 'note', note: 0, octave: 5, duration: 10, articulation: 0 },
  { kind: 'note', note: 2, octave: 5, duration: 3, articulation: 0 },
  { kind: 'note', note: 0, octave: 5, duration: 10, articulation: 0 },
  { kind: 'note', note: 1, octave: 5, duration: 5, articulation: 64 },
  { kind: 'note', note: 1, octave: 5, duration: 11, articulation: 64 },
  { kind: 'note', note: 1, octave: 5, duration: 11, articulation: 0 },
];
const notePattern74: readonly PatternEvent[] = [
  { kind: 'note', note: 0, octave: 5, duration: 15, articulation: 0 },
  { kind: 'instrument', instrument: 38 },
  { kind: 'note', note: 1, octave: 6, duration: 3, articulation: 0 },
  { kind: 'note', note: 0, octave: 6, duration: 10, articulation: 0 },
  { kind: 'note', note: 12, octave: 5, duration: 3, articulation: 0 },
  { kind: 'note', note: 0, octave: 5, duration: 10, articulation: 0 },
  { kind: 'note', note: 11, octave: 5, duration: 3, articulation: 0 },
  { kind: 'note', note: 0, octave: 5, duration: 10, articulation: 0 },
];
const notePattern75: readonly PatternEvent[] = [
  { kind: 'note', note: 10, octave: 5, duration: 10, articulation: 0 },
];
const notePattern76: readonly PatternEvent[] = [
  { kind: 'instrument', instrument: 38 },
  { kind: 'note', note: 7, octave: 5, duration: 3, articulation: 0 },
  { kind: 'note', note: 0, octave: 5, duration: 10, articulation: 0 },
  { kind: 'note', note: 6, octave: 5, duration: 3, articulation: 0 },
  { kind: 'note', note: 0, octave: 5, duration: 10, articulation: 0 },
  { kind: 'note', note: 5, octave: 5, duration: 3, articulation: 0 },
  { kind: 'note', note: 0, octave: 5, duration: 10, articulation: 0 },
];
const notePattern77: readonly PatternEvent[] = [
  { kind: 'note', note: 4, octave: 5, duration: 11, articulation: 0 },
  { kind: 'note', note: 4, octave: 5, duration: 11, articulation: 0 },
  { kind: 'note', note: 4, octave: 5, duration: 11, articulation: 0 },
  { kind: 'note', note: 4, octave: 5, duration: 11, articulation: 0 },
  { kind: 'note', note: 4, octave: 5, duration: 11, articulation: 0 },
  { kind: 'note', note: 0, octave: 5, duration: 5, articulation: 0 },
];
const soundTrack0: readonly SoundCommand[] = [
  { kind: 'playPattern', pattern: 0 },
  { kind: 'playPattern', pattern: 0 },
  { kind: 'playPattern', pattern: 1 },
  { kind: 'playPattern', pattern: 0 },
  { kind: 'playPattern', pattern: 2 },
  { kind: 'playPattern', pattern: 11 },
  { kind: 'playPattern', pattern: 11 },
  { kind: 'playPattern', pattern: 12 },
  { kind: 'playPattern', pattern: 12 },
  { kind: 'playPattern', pattern: 11 },
  { kind: 'playPattern', pattern: 13 },
  { kind: 'repeat', cursor: 5, count: 2 },
  { kind: 'jump', cursor: 0 },
];
const soundTrack1: readonly SoundCommand[] = [
  { kind: 'playPattern', pattern: 3 },
  { kind: 'playPattern', pattern: 3 },
  { kind: 'playPattern', pattern: 3 },
  { kind: 'playPattern', pattern: 3 },
  { kind: 'playPattern', pattern: 4 },
  { kind: 'jump', cursor: 0 },
];
const soundTrack2: readonly SoundCommand[] = [
  { kind: 'playPattern', pattern: 5 },
  { kind: 'playPattern', pattern: 5 },
  { kind: 'playPattern', pattern: 6 },
  { kind: 'playPattern', pattern: 5 },
  { kind: 'playPattern', pattern: 7 },
  { kind: 'playPattern', pattern: 11 },
  { kind: 'playPattern', pattern: 11 },
  { kind: 'playPattern', pattern: 12 },
  { kind: 'playPattern', pattern: 12 },
  { kind: 'playPattern', pattern: 11 },
  { kind: 'playPattern', pattern: 13 },
  { kind: 'playPattern', pattern: 14 },
  { kind: 'playPattern', pattern: 11 },
  { kind: 'playPattern', pattern: 6 },
  { kind: 'playPattern', pattern: 11 },
  { kind: 'playPattern', pattern: 15 },
  { kind: 'playPattern', pattern: 8 },
  { kind: 'playPattern', pattern: 9 },
  { kind: 'playPattern', pattern: 8 },
  { kind: 'playPattern', pattern: 10 },
  { kind: 'jump', cursor: 0 },
];
const soundTrack3: readonly SoundCommand[] = [
  { kind: 'playPattern', pattern: 3 },
  { kind: 'playPattern', pattern: 4 },
  { kind: 'playPattern', pattern: 0 },
  { kind: 'stop' },
];
const soundTrack4: readonly SoundCommand[] = [
  { kind: 'playPattern', pattern: 5 },
  { kind: 'playPattern', pattern: 2 },
  { kind: 'stop' },
];
const soundTrack5: readonly SoundCommand[] = [
  { kind: 'playPattern', pattern: 6 },
  { kind: 'playPattern', pattern: 1 },
  { kind: 'stop' },
];
const soundTrack6: readonly SoundCommand[] = [
  { kind: 'playPattern', pattern: 0 },
  { kind: 'stop' },
];
const soundTrack7: readonly SoundCommand[] = [
  { kind: 'playPattern', pattern: 2 },
  { kind: 'stop' },
];
const soundTrack8: readonly SoundCommand[] = [
  { kind: 'playPattern', pattern: 1 },
  { kind: 'stop' },
];
const soundTrack9: readonly SoundCommand[] = [
  { kind: 'playPattern', pattern: 0 },
  { kind: 'playPattern', pattern: 1 },
  { kind: 'stop' },
];
const soundTrack10: readonly SoundCommand[] = [
  { kind: 'playPattern', pattern: 0 },
  { kind: 'playPattern', pattern: 2 },
  { kind: 'stop' },
];
const soundTrack11: readonly SoundCommand[] = [{ kind: 'stop' }];
const soundTrack12: readonly SoundCommand[] = [
  { kind: 'playPattern', pattern: 0 },
  { kind: 'stop' },
];
const soundTrack13: readonly SoundCommand[] = [
  { kind: 'playPattern', pattern: 1 },
  { kind: 'stop' },
];
const soundTrack14: readonly SoundCommand[] = [
  { kind: 'playPattern', pattern: 2 },
  { kind: 'stop' },
];
const soundTrack15: readonly SoundCommand[] = [
  { kind: 'playPattern', pattern: 0 },
  { kind: 'stop' },
];
const soundTrack16: readonly SoundCommand[] = [{ kind: 'stop' }];
const soundTrack17: readonly SoundCommand[] = [{ kind: 'stop' }];
const soundTrack18: readonly SoundCommand[] = [
  { kind: 'playPattern', pattern: 0 },
  { kind: 'stop' },
];
const soundTrack19: readonly SoundCommand[] = [
  { kind: 'playPattern', pattern: 2 },
  { kind: 'stop' },
];
const soundTrack20: readonly SoundCommand[] = [
  { kind: 'playPattern', pattern: 1 },
  { kind: 'stop' },
];
const soundTrack21: readonly SoundCommand[] = [
  { kind: 'playPattern', pattern: 0 },
  { kind: 'stop' },
];
const soundTrack22: readonly SoundCommand[] = [
  { kind: 'playPattern', pattern: 2 },
  { kind: 'stop' },
];
const soundTrack23: readonly SoundCommand[] = [
  { kind: 'playPattern', pattern: 1 },
  { kind: 'stop' },
];
const soundTrack24: readonly SoundCommand[] = [
  { kind: 'playPattern', pattern: 0 },
  { kind: 'stop' },
];
const soundTrack25: readonly SoundCommand[] = [
  { kind: 'playPattern', pattern: 2 },
  { kind: 'stop' },
];
const soundTrack26: readonly SoundCommand[] = [
  { kind: 'playPattern', pattern: 1 },
  { kind: 'stop' },
];
const soundTrack27: readonly SoundCommand[] = [{ kind: 'stop' }];
const soundTrack28: readonly SoundCommand[] = [
  { kind: 'playPattern', pattern: 0 },
  { kind: 'stop' },
];
const soundTrack29: readonly SoundCommand[] = [
  { kind: 'playPattern', pattern: 1 },
  { kind: 'stop' },
];
const soundTrack30: readonly SoundCommand[] = [
  { kind: 'playPattern', pattern: 0 },
  { kind: 'stop' },
];
const soundTrack31: readonly SoundCommand[] = [
  { kind: 'playPattern', pattern: 1 },
  { kind: 'stop' },
];
const soundTrack32: readonly SoundCommand[] = [
  { kind: 'playPattern', pattern: 2 },
  { kind: 'stop' },
];
const soundTrack33: readonly SoundCommand[] = [
  { kind: 'playPattern', pattern: 0 },
  { kind: 'stop' },
];
const soundTrack34: readonly SoundCommand[] = [
  { kind: 'playPattern', pattern: 1 },
  { kind: 'stop' },
];
const soundTrack35: readonly SoundCommand[] = [{ kind: 'stop' }];
const soundTrack36: readonly SoundCommand[] = [
  { kind: 'playPattern', pattern: 0 },
  { kind: 'stop' },
];
const soundTrack37: readonly SoundCommand[] = [{ kind: 'stop' }];
const soundTrack38: readonly SoundCommand[] = [{ kind: 'stop' }];
const soundTrack39: readonly SoundCommand[] = [
  { kind: 'playPattern', pattern: 0 },
  { kind: 'stop' },
];
const soundTrack40: readonly SoundCommand[] = [
  { kind: 'playPattern', pattern: 1 },
  { kind: 'stop' },
];
const soundTrack41: readonly SoundCommand[] = [
  { kind: 'playPattern', pattern: 2 },
  { kind: 'stop' },
];
const soundTrack42: readonly SoundCommand[] = [
  { kind: 'playPattern', pattern: 0 },
  { kind: 'stop' },
];
const soundTrack43: readonly SoundCommand[] = [{ kind: 'stop' }];
const soundTrack44: readonly SoundCommand[] = [{ kind: 'stop' }];
const soundTrack45: readonly SoundCommand[] = [{ kind: 'stop' }];
const soundTrack46: readonly SoundCommand[] = [
  { kind: 'playPattern', pattern: 1 },
  { kind: 'stop' },
];
const soundTrack47: readonly SoundCommand[] = [
  { kind: 'playPattern', pattern: 0 },
  { kind: 'stop' },
];
const soundTrack48: readonly SoundCommand[] = [{ kind: 'stop' }];
const soundTrack49: readonly SoundCommand[] = [
  { kind: 'playPattern', pattern: 0 },
  { kind: 'stop' },
];
const soundTrack50: readonly SoundCommand[] = [
  { kind: 'playPattern', pattern: 1 },
  { kind: 'stop' },
];
const soundTrack51: readonly SoundCommand[] = [
  { kind: 'playPattern', pattern: 0 },
  { kind: 'stop' },
];
const soundTrack52: readonly SoundCommand[] = [
  { kind: 'playPattern', pattern: 1 },
  { kind: 'stop' },
];
const soundTrack53: readonly SoundCommand[] = [{ kind: 'stop' }];
const soundTrack54: readonly SoundCommand[] = [
  { kind: 'playPattern', pattern: 0 },
  { kind: 'stop' },
];
const soundTrack55: readonly SoundCommand[] = [{ kind: 'stop' }];
const soundTrack56: readonly SoundCommand[] = [{ kind: 'stop' }];
const soundTrack57: readonly SoundCommand[] = [
  { kind: 'playPattern', pattern: 0 },
  { kind: 'playPattern', pattern: 1 },
  { kind: 'jump', cursor: 1 },
];
const soundTrack58: readonly SoundCommand[] = [
  { kind: 'playPattern', pattern: 2 },
  { kind: 'playPattern', pattern: 3 },
  { kind: 'jump', cursor: 1 },
];
const soundTrack59: readonly SoundCommand[] = [
  { kind: 'playPattern', pattern: 4 },
  { kind: 'playPattern', pattern: 5 },
  { kind: 'jump', cursor: 1 },
];
const soundTrack60: readonly SoundCommand[] = [
  { kind: 'playPattern', pattern: 0 },
  { kind: 'stop' },
];
const soundTrack61: readonly SoundCommand[] = [
  { kind: 'playPattern', pattern: 1 },
  { kind: 'stop' },
];
const soundTrack62: readonly SoundCommand[] = [
  { kind: 'playPattern', pattern: 2 },
  { kind: 'stop' },
];
const soundTrack63: readonly SoundCommand[] = [
  { kind: 'playPattern', pattern: 2 },
  { kind: 'stop' },
];
const soundTrack64: readonly SoundCommand[] = [
  { kind: 'playPattern', pattern: 1 },
  { kind: 'stop' },
];
const soundTrack65: readonly SoundCommand[] = [
  { kind: 'playPattern', pattern: 0 },
  { kind: 'stop' },
];
const soundTrack66: readonly SoundCommand[] = [
  { kind: 'playPattern', pattern: 0 },
  { kind: 'stop' },
];
const soundTrack67: readonly SoundCommand[] = [
  { kind: 'playPattern', pattern: 1 },
  { kind: 'playPattern', pattern: 2 },
  { kind: 'repeat', cursor: 1, count: 8 },
  { kind: 'stop' },
];
const soundTrack68: readonly SoundCommand[] = [
  { kind: 'playPattern', pattern: 3 },
  { kind: 'playPattern', pattern: 4 },
  { kind: 'stop' },
];

export const SOUND_SEQUENCES: readonly SoundSequenceDefinition[] = [
  {
    tracks: [soundTrack0, soundTrack1, soundTrack2],
    patterns: [
      notePattern0,
      notePattern1,
      notePattern2,
      notePattern3,
      notePattern4,
      notePattern5,
      notePattern6,
      notePattern7,
      notePattern8,
      notePattern9,
      notePattern10,
      notePattern11,
      notePattern12,
      notePattern13,
      notePattern14,
      notePattern15,
    ],
  },
  {
    tracks: [soundTrack3, soundTrack4, soundTrack5],
    patterns: [
      notePattern16,
      notePattern17,
      notePattern18,
      notePattern19,
      notePattern20,
      notePattern21,
      notePattern22,
    ],
  },
  {
    tracks: [soundTrack6, soundTrack7, soundTrack8],
    patterns: [notePattern23, notePattern24, notePattern25],
  },
  {
    tracks: [soundTrack9, soundTrack10, soundTrack11],
    patterns: [notePattern26, notePattern27, notePattern28],
  },
  {
    tracks: [soundTrack12, soundTrack13, soundTrack14],
    patterns: [notePattern29, notePattern30, notePattern31],
  },
  { tracks: [soundTrack15, soundTrack16, soundTrack17], patterns: [notePattern32] },
  {
    tracks: [soundTrack18, soundTrack19, soundTrack20],
    patterns: [notePattern33, notePattern34, notePattern35],
  },
  {
    tracks: [soundTrack21, soundTrack22, soundTrack23],
    patterns: [notePattern36, notePattern37, notePattern38],
  },
  {
    tracks: [soundTrack24, soundTrack25, soundTrack26],
    patterns: [notePattern39, notePattern40, notePattern41],
  },
  { tracks: [soundTrack27, soundTrack28, soundTrack29], patterns: [notePattern42, notePattern43] },
  {
    tracks: [soundTrack30, soundTrack31, soundTrack32],
    patterns: [notePattern44, notePattern45, notePattern46],
  },
  { tracks: [soundTrack33, soundTrack34, soundTrack35], patterns: [notePattern47, notePattern48] },
  { tracks: [soundTrack36, soundTrack37, soundTrack38], patterns: [notePattern49] },
  {
    tracks: [soundTrack39, soundTrack40, soundTrack41],
    patterns: [notePattern50, notePattern51, notePattern52],
  },
  { tracks: [soundTrack42, soundTrack43, soundTrack44], patterns: [notePattern53] },
  { tracks: [soundTrack45, soundTrack46, soundTrack47], patterns: [notePattern54, notePattern55] },
  { tracks: [soundTrack48, soundTrack49, soundTrack50], patterns: [notePattern56, notePattern57] },
  { tracks: [soundTrack51, soundTrack52, soundTrack53], patterns: [notePattern58, notePattern59] },
  { tracks: [soundTrack54, soundTrack55, soundTrack56], patterns: [notePattern60] },
  {
    tracks: [soundTrack57, soundTrack58, soundTrack59],
    patterns: [
      notePattern61,
      notePattern62,
      notePattern63,
      notePattern64,
      notePattern65,
      notePattern66,
    ],
  },
  {
    tracks: [soundTrack60, soundTrack61, soundTrack62],
    patterns: [notePattern67, notePattern68, notePattern69],
  },
  {
    tracks: [soundTrack63, soundTrack64, soundTrack65],
    patterns: [notePattern70, notePattern71, notePattern72],
  },
  {
    tracks: [soundTrack66, soundTrack67, soundTrack68],
    patterns: [notePattern73, notePattern74, notePattern75, notePattern76, notePattern77],
  },
];
export const NOTE_PATTERNS: readonly (readonly PatternEvent[])[] = [
  notePattern0,
  notePattern1,
  notePattern2,
  notePattern3,
  notePattern4,
  notePattern5,
  notePattern6,
  notePattern7,
  notePattern8,
  notePattern9,
  notePattern10,
  notePattern11,
  notePattern12,
  notePattern13,
  notePattern14,
  notePattern15,
  notePattern16,
  notePattern17,
  notePattern18,
  notePattern19,
  notePattern20,
  notePattern21,
  notePattern22,
  notePattern23,
  notePattern24,
  notePattern25,
  notePattern26,
  notePattern27,
  notePattern28,
  notePattern29,
  notePattern30,
  notePattern31,
  notePattern32,
  notePattern33,
  notePattern34,
  notePattern35,
  notePattern36,
  notePattern37,
  notePattern38,
  notePattern39,
  notePattern40,
  notePattern41,
  notePattern42,
  notePattern43,
  notePattern44,
  notePattern45,
  notePattern46,
  notePattern47,
  notePattern48,
  notePattern49,
  notePattern50,
  notePattern51,
  notePattern52,
  notePattern53,
  notePattern54,
  notePattern55,
  notePattern56,
  notePattern57,
  notePattern58,
  notePattern59,
  notePattern60,
  notePattern61,
  notePattern62,
  notePattern63,
  notePattern64,
  notePattern65,
  notePattern66,
  notePattern67,
  notePattern68,
  notePattern69,
  notePattern70,
  notePattern71,
  notePattern72,
  notePattern73,
  notePattern74,
  notePattern75,
  notePattern76,
  notePattern77,
];
export const SOUND_TRACKS: readonly (readonly SoundCommand[])[] = [
  soundTrack0,
  soundTrack1,
  soundTrack2,
  soundTrack3,
  soundTrack4,
  soundTrack5,
  soundTrack6,
  soundTrack7,
  soundTrack8,
  soundTrack9,
  soundTrack10,
  soundTrack11,
  soundTrack12,
  soundTrack13,
  soundTrack14,
  soundTrack15,
  soundTrack16,
  soundTrack17,
  soundTrack18,
  soundTrack19,
  soundTrack20,
  soundTrack21,
  soundTrack22,
  soundTrack23,
  soundTrack24,
  soundTrack25,
  soundTrack26,
  soundTrack27,
  soundTrack28,
  soundTrack29,
  soundTrack30,
  soundTrack31,
  soundTrack32,
  soundTrack33,
  soundTrack34,
  soundTrack35,
  soundTrack36,
  soundTrack37,
  soundTrack38,
  soundTrack39,
  soundTrack40,
  soundTrack41,
  soundTrack42,
  soundTrack43,
  soundTrack44,
  soundTrack45,
  soundTrack46,
  soundTrack47,
  soundTrack48,
  soundTrack49,
  soundTrack50,
  soundTrack51,
  soundTrack52,
  soundTrack53,
  soundTrack54,
  soundTrack55,
  soundTrack56,
  soundTrack57,
  soundTrack58,
  soundTrack59,
  soundTrack60,
  soundTrack61,
  soundTrack62,
  soundTrack63,
  soundTrack64,
  soundTrack65,
  soundTrack66,
  soundTrack67,
  soundTrack68,
];
