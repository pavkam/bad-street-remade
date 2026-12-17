import { type GameSound, Strength } from './game-sound.js';
import { instrument, notes } from './notation.js';

/** How often the second voice repeats its last note. */
const REPEATS = 9;
const knockdownVibrato = instrument({ transpose: -1, vibrato: { depth: 48, halfCycleSteps: 3 } });

/** The player goes down. */
export const knockdown: GameSound = {
  name: 'knockdown',
  strength: Strength.Finish,
  voices: [
    function* chromatic() {
      yield* notes('hold/1');
      yield knockdownVibrato;
      yield* notes('D#5/12 hold/4 D5/12 hold/4 C#5/12 hold/4 C5/24~ C5/8~ C5/8');
    },
    function* octaveFall() {
      yield* notes('hold/2');
      yield knockdownVibrato;
      yield* notes('C6/12 hold/4 B5/12 hold/4 A#5/12 hold/4');

      for (let time = 0; time < REPEATS; time++) {
        yield* notes('A5/4');
      }
    },
    function* upperFall() {
      yield knockdownVibrato;
      yield* notes('F#5/12 hold/4 F5/12 hold/4 E5/12 hold/4 D#5/8 D#5/8 D#5/8 D#5/8 D#5/8 hold/24');
    },
  ],
};
