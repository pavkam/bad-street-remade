import { track } from '../audio/index.js';

/** The player lifts someone. */
export const liftStrike = track([
  function* ({ play, hold }) {
    yield hold(83);
    yield play('C0', 667);
    yield hold(333);
  },
  function* ({ play, glideTo }) {
    const vibrato = {
      depth: 254,
      periodMs: 222,
      stepped: true,
      begins: 'rising',
      pull: 3,
    } as const;

    yield play('F3', 28, { vibrato, legato: true });
    yield glideTo('C#3', 667, { cents: 12, vibrato });
  },
]);
