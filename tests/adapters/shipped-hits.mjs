// Hits of the shipped game by name, for the tables and sweeps over them. The game keeps no such list: a hit
// stands on the action or the unit that strikes with it.
import { hit } from '../../dist/units/hit.js';
import { Impact } from '../../dist/units/impact.js';
import { STRAIGHT_THROW } from '../../dist/units/projectiles/projectile.js';
import { unitKinds } from './shipped.mjs';
import { UnitKind } from './unit-kinds.mjs';

/** A blow that knocks down, which none of the player's attacks is. */
export const UNPLAYED_KNOCKDOWN = hit(Impact.Knockdown, { height: 56, near: 48, far: 88 });

/** The hits of each kind, in the order the sweeps draw them. */
const HITS_BY_KIND = [
  [
    UnitKind.Player,
    [
      'headbutt',
      'turningKnee',
      'piledriver',
      'kneeDrive',
      'jumpKick',
      'punchCombo',
      'lowGrab',
      'twoHandedPunch',
      'spinKick',
      'swingOpponent',
      'risingLowBlow',
      'overheadThrow',
    ],
  ],
  [UnitKind.Thug, ['outerStrike', 'upperCut', 'lowerCut']],
  [UnitKind.Basketball, ['ball']],
  [UnitKind.Banana, ['banana']],
  [UnitKind.Gorilla, ['arms']],
  [UnitKind.Bulldog, ['bite']],
  [UnitKind.BlackBelt, ['roll', 'diagonal', 'horizontal']],
  [UnitKind.Bruiser, ['belly']],
  [UnitKind.Biker, ['ride']],
  [UnitKind.FlyingHeart, ['touch']],
];

export const SHIPPED_HITS = Object.fromEntries([
  ['unplayed knockdown', UNPLAYED_KNOCKDOWN],
  ...HITS_BY_KIND.flatMap(([kind, names]) =>
    names.map((name) => [`${kind}.${name}`, unitKinds[kind].hits[name]]),
  ),
  ['straight throw', STRAIGHT_THROW.hit],
]);

for (const [name, shipped] of Object.entries(SHIPPED_HITS)) {
  if (shipped === undefined) {
    throw new RangeError(`The game has no hit ${name}`);
  }
}
