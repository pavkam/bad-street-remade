import { glideTo, hold, play, track } from '../audio/index.js';

/** The player drives a knee into a held opponent. */
export const kneeDrive = track([
  function* () {
    yield hold(83);
    yield play('C0', 667);
    yield hold(333);
  },
  function* () {
    const vibrato = {
      depth: 254,
      periodMs: 222,
      stepped: true,
      begins: 'rising',
      pull: 3,
    } as const;

    yield play('D3', 28, { vibrato, legato: true });
    yield glideTo('C3', 667, { cents: -19.5, vibrato });
  },
  function* () {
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
