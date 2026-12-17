import { instrument } from './notation.js';

// The instruments that more than one sound plays. One that a single sound plays stands in that sound.

export const awardSlide = instrument({ transpose: 1, glide: 3 });
export const fallingSlide = instrument({ glide: 21 });
export const heldDrone = instrument({ glide: 115 });
export const heldGlide = instrument({ transpose: -1, glide: 17 });
export const highStrike = instrument({
  transpose: 3,
  glide: 1,
  vibrato: { depth: 252, halfCycleSteps: 2 },
});
export const impactRise = instrument({
  transpose: 2,
  glide: 3,
  vibrato: { depth: 160, halfCycleSteps: 2, begins: 'falling' },
});
export const impactTop = instrument({
  transpose: 2,
  glide: 1,
  vibrato: { depth: 252, halfCycleSteps: 2 },
});
export const lowStrike = instrument({ vibrato: { depth: 9, halfCycleSteps: 4 } });
export const octaveWrap = instrument({ transpose: 7, glide: 21 });
export const tiedSlide = instrument({
  transpose: 2,
  glide: 52,
  vibrato: { depth: 255, halfCycleSteps: 2, begins: 'rising' },
});
export const wideVibrato = instrument({ vibrato: { depth: 79, halfCycleSteps: 4 } });
