import type { ScoreInstrument, SoundCue } from './music.js';

/** The build emits the same playable score module for Node and the browser bundle. */
declare const score: {
  readonly frequencyStepHz: number;
  readonly cues: readonly SoundCue[];
  readonly instruments: readonly ScoreInstrument[];
};
export default score;
