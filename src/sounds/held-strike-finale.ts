import { type GameSound, Strength } from './game-sound.js';
import { heldDrone, heldGlide, highStrike, lowStrike } from './instruments.js';
import { instrument, notes } from './notation.js';

const finaleAttack = instrument({
  transpose: -1,
  glide: 3,
  vibrato: { depth: 40, halfCycleSteps: 4, stepped: true, begins: 'rising' },
});

/** The player throws whom they held. */
export const heldStrikeFinale: GameSound = {
  name: 'held-strike-finale',
  strength: Strength.Finish,
  voices: [
    function* strikes() {
      yield heldDrone;
      yield* notes('G5/3 G5/2~ G4/2 G5/2~ G4/3 G5/2~ G4/3');
      yield lowStrike;
      yield* notes('C2/48~ C2/8');
    },
    function* middleFall() {
      yield finaleAttack;
      yield* notes('F5/1~ F2/8~');
      yield heldGlide;
      yield* notes('F2/8');
      yield highStrike;
      yield* notes('C6/48~ C6/8');
    },
    function* highFall() {
      yield finaleAttack;
      yield* notes('D5/1~ D2/8~');
      yield heldGlide;
      yield* notes('D2/8');
      yield instrument();
      yield* notes('G4/48~ G4/8');
    },
  ],
};
