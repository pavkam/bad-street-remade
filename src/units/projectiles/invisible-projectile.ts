import { ActorKind } from '../kinds.js';
import { ActorSize } from '../actor-size.js';
import { poseSheet } from '../shared/pose-sheet.js';
import { Projectile, STRAIGHT_THROW } from './projectile.js';
import { type ActionSelection } from '../action.js';
import { Impact } from '../../combat/impact.js';
import { enemy } from '../declaration.js';
import { ENTER_AT_OWNER } from '../../streets/entry.js';
import { hit, InteractionId } from '../../combat/hits.js';

const invisibleSheet = poseSheet(
  'invisible-projectile',
  {
    Hidden: {
      anchor: 24,
      hurt: { near: 6, far: 42, floor: 6, ceiling: 36 },
      picture: null,
    },
    // The original reached these two pictures by the scalper's pose numbers (verified by the pins).
    ScalperUpright: {
      anchor: 48,
      hurt: { near: 14, far: 32, floor: 76, ceiling: 116 },
      bearing: 4,
      picture: 'scalper/walk-upright',
    },
    ScalperWide: {
      anchor: 48,
      hurt: { near: 8, far: 26, floor: 74, ceiling: 122 },
      picture: 'scalper/walk-wide',
    },
  },
  { thrownFirst: 'Hidden' },
);

/** The projectile with no visible picture. Nothing in the shipped game throws it; it flies like the purse. */
class InvisibleProjectileActor extends Projectile {
  override initialBehavior(): ActionSelection {
    return this.flyFromStart(STRAIGHT_THROW);
  }
}

/** The projectile nobody sees, and the hit of whatever flies straight. */
export const invisibleProjectile = enemy({
  name: ActorKind.InvisibleProjectile,
  attributes: { size: ActorSize.Prop },
  poses: invisibleSheet,
  enters: { start: { entry: ENTER_AT_OWNER } },
  hits: {
    [InteractionId.ThrownObjectHit]: hit(Impact.Combination, {
      height: 32,
      near: 10,
      far: 40,
      damage: 2,
    }),
  },
  actor: () => InvisibleProjectileActor,
});
