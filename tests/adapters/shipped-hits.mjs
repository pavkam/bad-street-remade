// Every hit of the shipped game by name. The game keeps no such list: a hit stands on the action or the
// unit that strikes with it. The names and their order are those of the table the game had until
// 2026-12-17, by which the pins and the recordings know them.
import { hit } from '../../dist/units/hit.js';
import { Impact } from '../../dist/units/impact.js';
import { UnitKind } from '../../dist/units/kinds.js';
import { STRAIGHT_THROW } from '../../dist/units/projectiles/projectile.js';
import { unitKinds } from './shipped.mjs';

const hitsOf = (kind) => unitKinds[kind].hits;

/**
 * The player's knockdown, which none of his attacks strikes with (the two punches that did were never
 * played, docs/evidence/removed-actor-routines.md, "The player's knockdown hit").
 */
export const UNPLAYED_KNOCKDOWN = hit(Impact.Knockdown, { height: 56, near: 48, far: 88 });

export const SHIPPED_HITS = {
  knockdown: UNPLAYED_KNOCKDOWN,
  linked: hitsOf(UnitKind.Player).forwardStrike,
  airborne: hitsOf(UnitKind.Player).turningStrike,
  lift: hitsOf(UnitKind.Player).raisedStrike,
  combination: hitsOf(UnitKind.Player).liftStrike,
  light: hitsOf(UnitKind.Player).jumpKick,
  stagger: hitsOf(UnitKind.Player).combinationStrike,
  knockback: hitsOf(UnitKind.Player).forwardThrow,
  forward: hitsOf(UnitKind.Player).extendedStrike,
  upper: hitsOf(UnitKind.Player).sweep,
  'held-strike': hitsOf(UnitKind.Player).repeatedStrike,
  low: hitsOf(UnitKind.Player).risingStrike,
  transform: hitsOf(UnitKind.Player).heldLinkedStrike,
  'outer-strike': hitsOf(UnitKind.Mafioso).outerStrike,
  'blade-upper-cut': hitsOf(UnitKind.Mafioso).upperCut,
  'blade-lower-cut': hitsOf(UnitKind.Mafioso).lowerCut,
  basketball: hitsOf(UnitKind.Basketball).ball,
  banana: hitsOf(UnitKind.Banana).banana,
  arms: hitsOf(UnitKind.Gorilla).arms,
  bite: hitsOf(UnitKind.Bulldog).bite,
  roll: hitsOf(UnitKind.KarateGuy).roll,
  'diagonal-blast': hitsOf(UnitKind.KarateGuy).diagonal,
  'horizontal-blast': hitsOf(UnitKind.KarateGuy).horizontal,
  belly: hitsOf(UnitKind.Fatty).belly,
  'riding-motorcyclist': hitsOf(UnitKind.Motorcyclist).ride,
  pickup: hitsOf(UnitKind.FlyingHeart).touch,
  'thrown-object-hit': STRAIGHT_THROW.hit,
};

for (const [name, shipped] of Object.entries(SHIPPED_HITS)) {
  if (shipped === undefined) {
    throw new RangeError(`The game has no hit ${name}`);
  }
}

/** The name of a shipped hit. */
export function hitName(struckWith) {
  const name = Object.keys(SHIPPED_HITS).find((each) => SHIPPED_HITS[each] === struckWith);

  if (name === undefined) {
    throw new RangeError('The hit is not one of the shipped hits');
  }

  return name;
}

/** A hit as the pins hold it: its heights as rows from the attacker's ground, down the page. */
export function recordedHit({ impact, near, far, top, bottom, damage }) {
  return { height: 0 - top, heightBottom: 0 - bottom, near, far, action: impact, damage };
}
