import { UnitSize } from '../unit-size.js';
import { projectile, STRAIGHT_THROW } from './projectile.js';
import type { ActionSelection } from '../action.js';
import { unit } from '../declaration.js';
import { ENTER_AT_OWNER } from '../entry.js';

/** The projectile nobody sees. */
export const invisibleProjectile = unit({
  name: 'invisible-projectile',
  attributes: { size: UnitSize.Prop },
  poses: {
    Hidden: {
      anchor: 24,
      hurt: { near: 6, far: 42, floor: 6, ceiling: 36 },
      picture: null,
    },
    // These two pictures are reached by Shorty's pose numbers.
    ShortyFeetTogether: {
      frames: [{ picture: 'walk-foot-passing', offsetX: -1 }],
      anchor: 48,
      hurt: { near: 14, far: 32, floor: 76, ceiling: 116 },
      bearing: 6,
      picture: 'shorty/walk-feet-together',
    },
    ShortyLongStride: {
      bearing: -4,
      frames: [{ picture: 'walk-heel-lift', offsetX: -1 }],
      anchor: 48,
      hurt: { near: 8, far: 26, floor: 74, ceiling: 122 },
      picture: 'shorty/walk-long-stride',
    },
  },
  reactions: { thrownFirst: 'Hidden' },
  enters: { start: { entry: ENTER_AT_OWNER } },
  /** The projectile with no visible picture. Nothing in the shipped game throws it; it flies like the purse. */
  unit: () => (game, state) => {
    const base = projectile(game, state);
    const actor = Object.assign(base, {
      initialBehavior(): ActionSelection {
        return actor.flyFromStart(STRAIGHT_THROW);
      },
    });

    return actor;
  },
});
