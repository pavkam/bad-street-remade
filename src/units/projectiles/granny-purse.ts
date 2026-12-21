import { UnitSize } from '../unit-size.js';
import { UNTOUCHABLE } from '../shared/bodies.js';
import { projectile, STRAIGHT_THROW } from './projectile.js';
import type { ActionSelection } from '../action.js';
import type { UnitSequence } from '../unit-script.js';
import { companion } from '../declaration.js';
import { grannyProjectile } from '../../sounds/index.js';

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
    const base = projectile(game, state);
    const flyUntilHit = base.flyUntilHit.bind(base);
    const actor = Object.assign(base, {
      initialBehavior(): ActionSelection {
        return actor.flyFromStart(STRAIGHT_THROW);
      },

      /**
       * Its whistle ends where its flight does, on the player. The blow's percussion mixes over the
       * pitched effects and so cannot cut it, and a whistle left ringing would turn away the sound of
       * the granny's next spin.
       */
      *flyUntilHit(move: typeof STRAIGHT_THROW): UnitSequence {
        yield* flyUntilHit(move);
        actor.game.audio.stop(grannyProjectile);
      },
    });

    return actor;
  },
});
