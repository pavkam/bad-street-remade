import { track } from '../audio/index.js';

/** The bulldog barks as it attacks. */
export const bulldogAttack = track([
  function* ({ play, hold }) {
    const vibrato = { depth: 160, periodMs: 111, begins: 'falling', pull: 3 } as const;

    yield play('C2', 111, { vibrato });
    yield hold(56, { vibrato });
  },
  function* ({ play, hold }) {
    yield play('G1', 111);
    yield hold(56);
  },
]);
