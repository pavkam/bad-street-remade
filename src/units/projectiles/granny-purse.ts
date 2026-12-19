import { UnitKind } from '../kinds.js';
import { UnitSize } from '../unit-size.js';
import { UNTOUCHABLE } from '../shared/bodies.js';
import { projectile, STRAIGHT_THROW } from './projectile.js';
import type { ActionSelection } from '../action.js';
import { companion } from '../declaration.js';

/** The purse the granny throws. */
export const grannyPurse = companion({
  name: UnitKind.GrannyPurse,
  attributes: { size: UnitSize.Prop },
  poses: {
    Purse: { anchor: 24, hurt: UNTOUCHABLE, bottomInset: 16 },
  },
  reactions: { thrownFirst: 'Purse' },
  /** The purse a granny throws: it flies straight until it hits the player or leaves the screen. */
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
