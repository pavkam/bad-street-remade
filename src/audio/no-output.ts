import type { SoundOutput } from './index.js';

/** An output that makes no sound, for a synthesizer nobody listens to. */
export const NO_OUTPUT: SoundOutput = {
  playTone: () => undefined,
  playNoise: () => undefined,
  silence: () => undefined,
};
