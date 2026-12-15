// The numbers the recordings hold for hits. The original kept its hits in one table and a struck
// actor remembered its index; the game names them. The order below is that table, with the one entry
// no move requests (the recordings index past it, the geometry pin draws over all of them), which the
// game does not have: its definition is here.
import { FAMILIES, interactionsOf } from '../../../dist/game/actors/families.js';
import { Impact } from '../../../dist/game/actors/action.js';
import { InteractionId } from '../../../dist/game/actors/interactions.js';

export const RECORDED_HITS = [
  InteractionId.Knockdown,
  InteractionId.Linked,
  InteractionId.Airborne,
  InteractionId.Lift,
  InteractionId.Combination,
  InteractionId.Light,
  InteractionId.Stagger,
  InteractionId.Knockback,
  InteractionId.Forward,
  InteractionId.Upper,
  InteractionId.HeldStrike,
  InteractionId.Low,
  InteractionId.Guard,
  InteractionId.Transform,
  InteractionId.BladeUpperCut,
  InteractionId.BladeLowerCut,
  InteractionId.OuterStrike,
  InteractionId.Banana,
  InteractionId.ThrownObjectHit,
  InteractionId.Roll,
  InteractionId.DiagonalBlast,
  InteractionId.HorizontalBlast,
  InteractionId.Basketball,
  InteractionId.Bite,
  InteractionId.Arms,
  'unreferenced',
  InteractionId.Pickup,
  InteractionId.Belly,
  InteractionId.RidingMotorcyclist,
];

/** The hit no move requests, as the geometry code reads a hit (world units). */
const UNREFERENCED = {
  height: -30,
  heightBottom: -30,
  near: 0,
  far: 32,
  action: Impact.Combination,
  damage: 2,
};

const OWN = interactionsOf(FAMILIES);

/** Every recorded hit's definition in recorded order: the game's own, and the one it lacks. */
export const RECORDED_INTERACTIONS = RECORDED_HITS.map((name) =>
  name === 'unreferenced' ? UNREFERENCED : OWN[name],
);

/** The number a recording holds for a hit's name. */
export function hitNumber(name) {
  const number = RECORDED_HITS.indexOf(name);

  if (number < 0) {
    throw new RangeError(`The recordings have no hit ${name}`);
  }

  return number;
}

/** The number a recording holds for a hit's definition, by identity. */
export function hitNumberOfDefinition(definition) {
  const number = RECORDED_INTERACTIONS.indexOf(definition);

  if (number < 0) {
    throw new RangeError('The definition is not a recorded hit');
  }

  return number;
}
