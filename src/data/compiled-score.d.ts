import type { SoundSequenceDefinition } from './music.js';
import type { InstrumentDefinition } from './types.js';

/** Emitted by tools/build.mjs from assets/music for Node and the browser bundle. */
declare const score: {
  readonly cues: readonly {
    readonly id: number;
    readonly name: string;
    readonly definition: SoundSequenceDefinition;
  }[];
  readonly patches: readonly { readonly id: number; readonly settings: InstrumentDefinition }[];
};

export default score;
