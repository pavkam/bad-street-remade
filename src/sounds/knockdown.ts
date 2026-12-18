import { hold, play, track } from '../audio/index.js';

const REPEATS = 9;

/** The player goes down. */
export const knockdown = track([
  function* () {
    yield hold(28);
    const vibrato = { depth: 48, periodMs: 167 } as const;

    yield play('D#4', 333, { vibrato });
    yield hold(111, { vibrato });
    yield play('D4', 333, { vibrato });
    yield hold(111, { vibrato });
    yield play('C#4', 333, { vibrato });
    yield hold(111, { vibrato });
    yield play('C4', 667, { vibrato, legato: true });
    yield play('C4', 222, { vibrato, legato: true });
    yield play('C4', 222, { vibrato });
  },
  function* () {
    const vibrato = { depth: 48, periodMs: 167 };

    yield hold(56);
    yield play('C5', 333, { vibrato });
    yield hold(111, { vibrato });
    yield play('B4', 333, { vibrato });
    yield hold(111, { vibrato });
    yield play('A#4', 333, { vibrato });
    yield hold(111, { vibrato });

    for (let time = 0; time < REPEATS; time++) {
      yield play('A4', 111, { vibrato });
    }
  },
  function* () {
    const vibrato = { depth: 48, periodMs: 167 } as const;

    yield play('F#4', 333, { vibrato });
    yield hold(111, { vibrato });
    yield play('F4', 333, { vibrato });
    yield hold(111, { vibrato });
    yield play('E4', 333, { vibrato });
    yield hold(111, { vibrato });
    yield play('D#4', 222, { vibrato });
    yield play('D#4', 222, { vibrato });
    yield play('D#4', 222, { vibrato });
    yield play('D#4', 222, { vibrato });
    yield play('D#4', 222, { vibrato });
    yield hold(667, { vibrato });
  },
]);
