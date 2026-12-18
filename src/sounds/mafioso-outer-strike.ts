import { glideTo, hold, play, track } from '../audio/index.js';

/** The mafioso's outer strike. */
export const mafiosoOuterStrike = track([
  () => [],
  function* () {
    const vibrato = { depth: 255, periodMs: 111, begins: 'rising', pull: 52 } as const;

    yield play('A#5', 56, { vibrato, legato: true });
    yield glideTo('G6', 83, { cents: -28.3, vibrato, legato: true });
    yield glideTo('D#6', 83, { cents: -8.2, vibrato, legato: true });
    yield glideTo('A#5', 333, { overMs: 83.333, vibrato });
  },
  function* () {
    yield play('G13', 83, { legato: true });
    yield glideTo('D#6', 250, { cents: 10.85, wraps: -3 });
    yield hold(333, { on: 'G12' });
  },
]);
