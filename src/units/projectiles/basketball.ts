import { projectile } from './projectile.js';
import { Impact } from '../impact.js';
import { SpawnBehavior, type Starts } from '../action.js';
import { UnitSize } from '../unit-size.js';
import { UNTOUCHABLE } from '../shared/bodies.js';
import { Interruption } from '../state.js';
import { step } from '../shared/frames.js';
import { companion } from '../declaration.js';
import { hit } from '../hit.js';
import type { UnitSequence } from '../unit-script.js';

/** The ball the dribbler throws. */
export const basketball = companion({
  name: 'basketball',
  attributes: { size: UnitSize.Prop },
  poses: {
    ThrownBasketball: {
      frames: ['thrown-basketball-quarter-turn', 'thrown-basketball-half-turn'],
      durationMs: 210,
      loop: true,
      picture: 'dribbler/thrown-basketball',
      anchor: 24,
      hurt: UNTOUCHABLE,
      bearing: 8,
      // The picture is 16 by 14 so the ball looks round on the 4:3 screen. One row of inset keeps
      // its centre where a 16-row drawing has it.
      bottomInset: 1,
    },
  },
  /** The thrown ball: it flies on, up and down at random, until it hits or leaves the play area. */
  hits: {
    ball: hit(Impact.Combination, { height: { top: 30, bottom: 20 }, near: 0, far: 32, damage: 4 }),
  },
  unit:
    ({ poses, hits }) =>
    (game, state) => {
      const base = projectile(game, state);

      const starts: Starts = {
        [SpawnBehavior.Default]: () => actor.throwBasketball(),
      };
      const actor = Object.assign(base, {
        starts,

        *throwBasketball(): UnitSequence {
          actor.setInterruption(Interruption.ByNothing);
          const phase = actor.chooseRandomHeightPhase();

          actor.copyPartnerMovementFacing();
          actor.leaveAtScreenEdge();

          do {
            if (actor.isAboveHighRowLimit()) {
              break;
            }

            actor.applyRandomHeightOffsetAndResetMotionPhase(phase);
            yield actor.presentFrame(step(poses.ThrownBasketball, { unitsPerSecond: 378 }));
          } while (!actor.strike(hits.ball));

          yield actor.remove();
        },
      });

      return actor;
    },
});
