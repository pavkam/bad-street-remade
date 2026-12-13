import type { SoundSequenceDefinition } from './music.js';
import type { InstrumentDefinition } from './types.js';

/** Emitted by tools/build.mjs from assets/music for Node and the browser bundle. */
declare const score: {
  readonly sequences: readonly SoundSequenceDefinition[];
  readonly instruments: readonly InstrumentDefinition[];
};

export default score;
