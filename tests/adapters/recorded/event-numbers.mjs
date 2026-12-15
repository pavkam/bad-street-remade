// The numbers the recordings hold for impacts and actor signals. The game names them; nothing in it
// orders them or counts with them. Impacts 1 to 6, 8 and 9 were unused.
import { ActorSignal, Impact } from '../../../dist/game/actors/action.js';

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
  // The impact no hit delivers (docs/removed-actor-routines.md): the game has no member for it.
  guard: 23,
  [Impact.Transform]: 24,
};

const SIGNAL_NUMBERS = {
  [ActorSignal.Jump]: 10,
  [ActorSignal.Blast]: 11,
  [ActorSignal.ThrowRelease]: 25,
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

/** The number a recording holds for an actor signal's name. */
export const signalNumber = (name) => numbered(SIGNAL_NUMBERS, name, 'signal');
