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

/**
 * The rows the banana falls in one update; a throw keeps one of them. It falls more gently than the
 * basketball so that it can be seen coming, and still reaches a player some 50 to 170 units away.
 */
// eslint-disable-next-line @typescript-eslint/no-magic-numbers -- rows per update, one per throw
const BANANA_DROPS = [8, 7, 6, 5] as const;

/** One that has missed slides on over the street, slower in every update, in world units per second. */
// eslint-disable-next-line @typescript-eslint/no-magic-numbers -- speeds, one per update
const SLIDE_SPEEDS = [117, 81, 45, 18] as const;

/** Then it hops and falls past the bottom of the picture: the rows it drops in each update. */
// eslint-disable-next-line @typescript-eslint/no-magic-numbers -- rows, one per update
const TUMBLE_DROPS = [-4, 6, 16, 28] as const;

const TUMBLE_SPEED = 54;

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
      /** How far below the street one that has missed is drawn; undefined as long as it can hit. */
      let below: number | undefined;
      const starts: Starts = { [SpawnBehavior.Default]: () => actor.spinBanana() };
      const actor = Object.assign(base, {
        starts,
        /** It turns over in every frame as it sinks, until it hits. One that misses ends on the street. */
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

              if (!actor.strike(banana)) {
                if (actor.isAboveHighRowLimit()) {
                  continue;
                }

                actor.applyRandomHeightOffsetAndResetMotionPhase(phase, BANANA_DROPS);
                actor.face('backward');
                yield actor.presentFrame(spin);

                if (!actor.strike(banana)) {
                  continue;
                }
              }
            } else {
              yield* actor.slideOff();
            }

            yield actor.remove();

            return;
          }
        },

        /** Spent, it hits nobody. It is gone soon: a street is not clear, and nothing else is thrown, while it lies there. */
        *slideOff(): UnitSequence {
          state.y = STREET_ROW;
          below = 0;

          // Turned over in every frame, one so slow would shiver.
          actor.face('forward');

          for (const unitsPerSecond of SLIDE_SPEEDS) {
            yield actor.presentFrame(step(poses.ThrownBanana, { unitsPerSecond }));
          }

          for (const drop of TUMBLE_DROPS) {
            below += drop;
            yield actor.presentFrame(step(poses.ThrownBanana, { unitsPerSecond: TUMBLE_SPEED }));
          }
        },

        /** The street holds it up, however far its row has fallen, until it tumbles off. */
        sprite(): ReturnType<typeof spritePlacement> {
          const banana = spritePlacement(state);

          if (!banana) {
            return undefined;
          }

          const foot =
            below === undefined ? Math.min(banana.bottom, STREET_ROW) : STREET_ROW + below;

          return { ...banana, top: banana.top + foot - banana.bottom, bottom: foot };
        },
      });

      return actor;
    },
});
