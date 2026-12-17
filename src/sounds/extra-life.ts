import { type GameSound, Strength } from './game-sound.js';
import { awardSlide } from './instruments.js';
import { notes } from './notation.js';

/** The player earns a life, or collects a heart. */
export const extraLife: GameSound = {
  name: 'extra-life',
  strength: Strength.Fanfare,
  voices: [
    function* upperChime() {
      yield awardSlide;
      yield* notes('C4/72');
    },
    function* lowerChime() {
      yield awardSlide;
      yield* notes('G2/72');
    },
  ],
};
