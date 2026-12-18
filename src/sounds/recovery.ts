import { glideTo, hold, play, track } from '../audio/index.js';

/** Someone recovers and appears again. */
export const recovery = track([
  function* () {
    yield hold(28);
    yield hold(500);
    const vibrato = { depth: 64, periodMs: 111, stepped: true } as const;

    yield play('G#2', 28, { vibrato, legato: true });
    yield play('B3', 2000, { vibrato });
    yield hold(667, { vibrato });
  },
  function* () {
    yield play('D1', 28, { legato: true });
    yield glideTo('G2', 500, { cents: 6 });
    yield play('C2', 28, { legato: true });
    yield glideTo('A2', 1333, { cents: 34, legato: true });
    yield glideTo('D#3', 1333, { cents: 43 });
  },
  function* () {
    yield play('C2', 28, { legato: true });
    yield glideTo('F3', 500, { cents: -39 });
    yield play('C2', 28, { legato: true });
    yield glideTo('A2', 1333, { cents: 34, legato: true });
    yield glideTo('D#3', 1333, { cents: 43 });
  },
]);
