import { track } from '../audio/index.js';

/** The player throws whom they held. */
export const heldStrikeFinale = track([
  function* ({ play, glideTo }) {
    yield play('G5', 83);
    yield play('G5', 56, { legato: true });
    yield glideTo('C#5', 56, { cents: 12.1 });
    yield play('G5', 56, { legato: true });
    yield glideTo('A4', 83, { cents: 22.9 });
    yield play('G5', 56, { legato: true });
    yield glideTo('A4', 83, { cents: 22.9 });
    const vibrato = { depth: 9, periodMs: 222 } as const;

    yield play('C2', 1333, { vibrato, legato: true });
    yield play('C2', 222, { vibrato });
  },
  function* ({ play, glideTo }) {
    const vibrato = { depth: 40, periodMs: 222, stepped: true, begins: 'rising', pull: 3 } as const;

    yield play('D4', 28, { vibrato, legato: true });
    yield glideTo('D4', 222, { cents: -17.3, vibrato, legato: true });
    yield glideTo('C#4', 222, { cents: -18.4 });
    yield play('G4', 1333, { legato: true });
    yield play('G4', 222);
  },
]);
