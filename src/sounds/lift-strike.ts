import { type GameSound, Strength } from './game-sound.js';
import { instrument, notes } from './notation.js';

const liftVibrato = instrument({
  transpose: -1,
  glide: 3,
  vibrato: { depth: 254, halfCycleSteps: 4, stepped: true, begins: 'rising' },
});

/** The player lifts someone. */
export const liftStrike: GameSound = {
  name: 'lift-strike',
  strength: Strength.Lift,
  voices: [
    function* pickup() {
      yield instrument();
      yield* notes('hold/3 C0/24 hold/12');
    },
    function* sixth() {
      yield liftVibrato;
      yield* notes('D4/1~ A3/24');
    },
    function* second() {
      yield liftVibrato;
      yield* notes('F4/1~ C#4/24');
    },
  ],
};
