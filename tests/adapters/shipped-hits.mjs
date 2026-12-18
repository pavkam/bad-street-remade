// Every hit of the shipped game by name. The game keeps no such list: a hit stands on the action or the
// unit that strikes with it. The names and their order are those of the table the game had until
// 2026-12-17, by which the pins and the recordings know them.
import { hit } from '../../dist/combat/index.js';
import { Impact } from '../../dist/units/impact.js';
import { UnitKind } from '../../dist/units/kinds.js';
import {
  CombinationStrike,
  ExtendedStrike,
  ForwardStrike,
  ForwardThrow,
  HeldLinkedStrike,
  JumpKick,
  LiftStrike,
  RaisedStrike,
  RepeatedStrike,
  RisingStrike,
  Sweep,
  TurningStrike,
} from '../../dist/units/player/actions/index.js';
import { STRAIGHT_THROW } from '../../dist/units/projectiles/projectile.js';
import { UNIT_CLASSES } from './shipped.mjs';

const hitsOf = (kind) => UNIT_CLASSES[kind].hits;

/**
 * The player's knockdown, which none of his attacks strikes with (the two punches that did were never
 * played, docs/evidence/removed-actor-routines.md, "The player's knockdown hit").
 */
export const UNPLAYED_KNOCKDOWN = hit(Impact.Knockdown, { height: 56, near: 48, far: 88 });

export const SHIPPED_HITS = {
  knockdown: UNPLAYED_KNOCKDOWN,
  linked: ForwardStrike.hit,
  airborne: TurningStrike.hit,
  lift: RaisedStrike.hit,
  combination: LiftStrike.hit,
  light: JumpKick.hit,
  stagger: CombinationStrike.hit,
  knockback: ForwardThrow.hit,
  forward: ExtendedStrike.hit,
  upper: Sweep.hit,
  'held-strike': RepeatedStrike.hit,
  low: RisingStrike.hit,
  transform: HeldLinkedStrike.hit,
  'outer-strike': hitsOf(UnitKind.Mafioso).outerStrike,
  'blade-upper-cut': hitsOf(UnitKind.MafiosoBlade).upperCut,
  'blade-lower-cut': hitsOf(UnitKind.MafiosoBlade).lowerCut,
  basketball: hitsOf(UnitKind.Basketball).ball,
  banana: hitsOf(UnitKind.GorillaAttack).banana,
  arms: hitsOf(UnitKind.GorillaAttack).arms,
  bite: hitsOf(UnitKind.Bulldog).bite,
  roll: hitsOf(UnitKind.KarateGuy).roll,
  'diagonal-blast': hitsOf(UnitKind.KarateHands).diagonal,
  'horizontal-blast': hitsOf(UnitKind.KarateHands).horizontal,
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
