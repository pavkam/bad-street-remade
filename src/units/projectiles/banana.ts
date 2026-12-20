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

/** The banana travels independently after the gorilla throws it. */
export const banana = companion({
  name: 'banana',
  attributes: { size: UnitSize.Prop },
  poses: {
    ThrownBanana: {
      frames: [{ picture: 'thrown-banana-turn', offsetX: -1 }],
      durationMs: 160,
      loop: true,
      picture: 'gorilla/thrown-banana',
      anchor: 24,
      hurt: UNTOUCHABLE,
      bearing: 5,
      bottomInset: 20,
      height: 18,
    },
  },
  hits: { banana: hit(Impact.Combination, { height: 32, near: 0, far: 24, damage: 2 }) },
  unit:
    ({ poses, hits }) =>
    (game, state) => {
      const base = projectile(game, state);
      const starts: Starts = { [SpawnBehavior.Default]: () => actor.spinBanana() };
      const actor = Object.assign(base, {
        starts,
        /** It turns over in every frame, up and down at random, until it hits or leaves the play area. */
        *spinBanana(): UnitSequence {
          const spin = step(poses.ThrownBanana, { unitsPerSecond: 270 });
          const { banana } = hits;

          actor.setInterruption(Interruption.ByNothing);
          actor.state.doubledLines = false;
          const phase = actor.chooseRandomHeightPhase();

          actor.copyPartnerMovementFacing();
          actor.leaveAtScreenEdge();

          for (;;) {
            if (!actor.isAboveHighRowLimit()) {
              actor.applyRandomHeightOffsetAndResetMotionPhase(phase);
              actor.face('forward');
              yield actor.presentFrame(spin);

              if (!actor.strike(banana) && !actor.isAboveHighRowLimit()) {
                actor.applyRandomHeightOffsetAndResetMotionPhase(phase);
                actor.face('backward');
                yield actor.presentFrame(spin);

                if (!actor.strike(banana)) {
                  continue;
                }
              }
            }

            yield actor.remove();

            return;
          }
        },
      });

      return actor;
    },
});
