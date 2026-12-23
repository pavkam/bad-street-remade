import { projectile } from './projectile.js';
import { STREET_ROW } from '../../geometry.js';
import { spritePlacement } from '../geometry.js';
import { Impact } from '../impact.js';
import { SpawnBehavior, type Starts } from '../action.js';
import { UnitSize } from '../unit-size.js';
import { UNTOUCHABLE } from '../shared/bodies.js';
import { Interruption } from '../state.js';
import { step } from '../shared/frames.js';
import { companion } from '../declaration.js';
import { hit } from '../hit.js';
import type { UnitSequence } from '../unit-script.js';

declare module '../action.js' {
  interface FamilyBehaviors {
    /** Thrown from close by, straight at the face. */
    'point-blank': true;
  }
}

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
  /** The thrown ball: it falls as it flies, at a rate picked for the throw, until it hits or is spent. */
  hits: {
    ball: hit(Impact.Combination, { height: { top: 30, bottom: 20 }, near: 0, far: 32, damage: 4 }),
    /** Put in the face of one who tried for the dribbler's head: it stings more than it hurts. */
    // It flies at the height of his head, and takes him anywhere from the brow to the chest.
    inTheFace: hit(Impact.Combination, {
      height: { top: 30, bottom: -20 },
      near: 0,
      far: 32,
      damage: 2,
    }),
  },
  unit:
    ({ poses, hits }) =>
    (game, state) => {
      const base = projectile(game, state);

      const starts: Starts = {
        [SpawnBehavior.Default]: () => actor.throwBasketball(),
        // Level and at the height it left his hands, until it meets a face or the edge of the screen.
        'point-blank': () => actor.flyLevel(),
      };
      const actor = Object.assign(base, {
        starts,

        *flyLevel(): UnitSequence {
          actor.setInterruption(Interruption.ByNothing);
          actor.copyPartnerMovementFacing();
          actor.leaveAtScreenEdge();

          do {
            yield actor.presentFrame(step(poses.ThrownBasketball, { unitsPerSecond: 378 }));
          } while (!actor.strike(hits.inTheFace));

          yield actor.remove();
        },

        *throwBasketball(): UnitSequence {
          actor.setInterruption(Interruption.ByNothing);
          const phase = actor.chooseRandomHeightPhase();
          const flight = step(poses.ThrownBasketball, { unitsPerSecond: 378 });

          actor.copyPartnerMovementFacing();
          actor.leaveAtScreenEdge();

          actor.applyRandomHeightOffsetAndResetMotionPhase(phase);

          // Its row falls on past the street, and with it the height it strikes at, to the end of the page.
          while (!actor.isAboveHighRowLimit()) {
            yield actor.presentFrame(flight);

            if (actor.strike(hits.ball)) {
              yield actor.remove();

              return;
            }

            actor.applyRandomHeightOffsetAndResetMotionPhase(phase);
          }

          // Spent, it rolls out of the picture and hits nobody.
          for (;;) {
            actor.state.y = STREET_ROW;
            actor.applyRandomHeightOffsetAndResetMotionPhase(phase);
            yield actor.presentFrame(flight);
          }
        },

        /** The street holds the ball up, however far its row has fallen. */
        sprite(): ReturnType<typeof spritePlacement> {
          const ball = spritePlacement(state);
          const sunk = ball ? Math.max(0, ball.bottom - STREET_ROW) : 0;

          return ball && { ...ball, top: ball.top - sunk, bottom: ball.bottom - sunk };
        },
      });

      return actor;
    },
});
