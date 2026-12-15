import type { ScoreInstruments, SoundCue } from './music.js';

/** The build emits the same playable score module for Node and the browser bundle. */
declare const score: {
  readonly frequencyStepHz: number;
  readonly cues: Readonly<Record<string, SoundCue>>;
  readonly instruments: ScoreInstruments;
};
export default score;
