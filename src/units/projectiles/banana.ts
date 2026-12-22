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

/**
 * The rows the banana falls in one update; a throw keeps one of them. It falls more gently than the
 * basketball so that it can be seen coming, and still reaches a player some 50 to 170 units away.
 */
// eslint-disable-next-line @typescript-eslint/no-magic-numbers -- rows per update, one per throw
const BANANA_DROPS = [8, 7, 6, 5] as const;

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
  hits: {
    banana: hit(Impact.Combination, {
      height: { top: 42, bottom: 32 },
      near: 0,
      far: 24,
      damage: 2,
    }),
  },
  unit:
    ({ poses, hits }) =>
    (game, state) => {
      const base = projectile(game, state);

      state.doubledLines = false;
      const starts: Starts = { [SpawnBehavior.Default]: () => actor.spinBanana() };
      const actor = Object.assign(base, {
        starts,
        /** It turns over in every frame, up and down at random, until it hits or leaves the play area. */
        *spinBanana(): UnitSequence {
          const spin = step(poses.ThrownBanana, { unitsPerSecond: 162 });
          const { banana } = hits;

          actor.setInterruption(Interruption.ByNothing);
          const phase = actor.chooseRandomHeightPhase();

          actor.copyPartnerMovementFacing();
          actor.leaveAtScreenEdge();

          for (;;) {
            if (!actor.isAboveHighRowLimit()) {
              actor.applyRandomHeightOffsetAndResetMotionPhase(phase, BANANA_DROPS);
              actor.face('forward');
              yield actor.presentFrame(spin);

              if (!actor.strike(banana) && !actor.isAboveHighRowLimit()) {
                actor.applyRandomHeightOffsetAndResetMotionPhase(phase, BANANA_DROPS);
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
