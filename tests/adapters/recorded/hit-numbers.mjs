// The numbers the recordings hold for hits. The original kept its hits in one table and a struck
// actor remembered its index; the game names them. The order below is that table, with the two entries
// no move requests (the recordings index past them, the geometry pin draws over all of them), which
// the game does not have: their definitions are here.
import { hit } from '../../../dist/combat/index.js';
import { Impact } from '../../../dist/units/impact.js';
import { recordedHit, SHIPPED_HITS } from '../shipped-hits.mjs';

export const RECORDED_HITS = [
  'knockdown',
  'linked',
  'airborne',
  'lift',
  'combination',
  'light',
  'stagger',
  'knockback',
  'forward',
  'upper',
  'held-strike',
  'low',
  'guard',
  'transform',
  'blade-upper-cut',
  'blade-lower-cut',
  'outer-strike',
  'banana',
  'thrown-object-hit',
  'roll',
  'diagonal-blast',
  'horizontal-blast',
  'basketball',
  'bite',
  'arms',
  'unreferenced',
  'pickup',
  'belly',
  'riding-motorcyclist',
];

/** The two hits no move requests. */
const GUARD = hit('guard', { height: 30, near: 26, far: 66 });
const UNREFERENCED = hit(Impact.Combination, { height: 30, near: 0, far: 32, damage: 2 });

/** Every recorded hit in recorded order: the game's own, and the two it lacks. */
export const RECORDED_HIT_VALUES = RECORDED_HITS.map((name) =>
  name === 'unreferenced' ? UNREFERENCED : name === 'guard' ? GUARD : SHIPPED_HITS[name],
);

/** The same as the original's table holds them. */
export const RECORDED_INTERACTIONS = RECORDED_HIT_VALUES.map(recordedHit);

/** The number a recording holds for a hit's name. */
export function hitNumber(name) {
  const number = RECORDED_HITS.indexOf(name);

  if (number < 0) {
    throw new RangeError(`The recordings have no hit ${name}`);
  }

  return number;
}
