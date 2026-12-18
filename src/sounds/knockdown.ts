import { track } from '../audio/index.js';

/** The player goes down. */
export const knockdown = track([
  function* ({ play, hold }) {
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
  function* ({ play, hold }) {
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
