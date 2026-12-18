import { track } from '../audio/index.js';

/** The mafioso's middle strike. */
export const mafiosoMiddleStrike = track([
  // Nothing to play.
  () => [],
  function* ({ play, glideTo }) {
    const vibrato = { depth: 255, periodMs: 111, begins: 'rising', pull: 52 } as const;

    yield play('A#5', 56, { vibrato, legato: true });
    yield glideTo('G6', 83, { cents: -28.3, vibrato, legato: true });
    yield glideTo('D#6', 83, { cents: -8.2, vibrato, legato: true });
    yield glideTo('A#5', 250, { overMs: 83.333, vibrato });
  },
]);
