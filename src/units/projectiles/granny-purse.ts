import { UnitSize } from '../unit-size.js';
import { UNTOUCHABLE } from '../shared/bodies.js';
import { projectile, STRAIGHT_THROW } from './projectile.js';
import type { ActionSelection } from '../action.js';
import { companion } from '../declaration.js';
import { hasActed } from '../state.js';
import { spritePlacement } from '../geometry.js';

/** The purse the granny throws. */
export const grannyPurse = companion({
  name: 'granny-purse',
  attributes: { size: UnitSize.Prop },
  poses: {
    ThrownPurse: {
      frames: [{ picture: 'thrown-purse-tilted', offsetX: 1 }],
      durationMs: 220,
      loop: true,
      picture: 'granny/thrown-purse',
      anchor: 24,
      hurt: UNTOUCHABLE,
      bottomInset: 16,
    },
  },
  reactions: { thrownFirst: 'ThrownPurse' },
  /** The purse a granny throws: it flies straight until it hits the player or leaves the screen. */
  unit: () => (game, state) => {
    const actor = Object.assign(projectile(game, state), {
      /** The picture in which she lets go still shows it in her hand. */
      sprite(): ReturnType<typeof spritePlacement> {
        return hasActed(state) ? spritePlacement(state) : undefined;
      },

      initialBehavior(): ActionSelection {
        return actor.flyFromStart(STRAIGHT_THROW);
      },
    });

    return actor;
  },
});
