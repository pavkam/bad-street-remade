// The numbers the recordings hold for impacts. The game names them; nothing in it orders them or
// counts with them. Impacts 1 to 6, 8 and 9 were unused; the actor signals took 10 (jump), 11 (blast)
// and 25 (throw release) of the same range, which no test reads.
import { Impact } from '../../../dist/game/actors/action.js';

const IMPACT_NUMBERS = {
  [Impact.Knockdown]: 7,
  [Impact.Linked]: 12,
  [Impact.Airborne]: 13,
  [Impact.Lift]: 14,
  [Impact.Combination]: 15,
  [Impact.Light]: 16,
  [Impact.Stagger]: 17,
  [Impact.Knockback]: 18,
  [Impact.Forward]: 19,
  [Impact.Upper]: 20,
  [Impact.HeldStrike]: 21,
  [Impact.Low]: 22,
  // The impact no hit delivers (docs/evidence/removed-actor-routines.md): the game has no member for it.
  guard: 23,
  [Impact.Transform]: 24,
};

function numbered(table, name, what) {
  const number = table[name];

  if (number === undefined) {
    throw new RangeError(`The recordings have no ${what} ${name}`);
  }

  return number;
}

/** The number a recording holds for an impact's name. */
export const impactNumber = (name) => numbered(IMPACT_NUMBERS, name, 'impact');
