import { pimpCrew } from './pimp.js';
import { Interruption } from '../state.js';
import { grannyProjectile, grannyTurn } from '../../sounds/index.js';
import { SpawnBehavior, type Starts } from '../action.js';
import { Impact } from '../impact.js';
import { stiletto } from '../projectiles/stiletto.js';
import { fourFrameExit } from './walks.js';
import { fighter } from './fighter.js';
import { enemy } from '../declaration.js';
import { hit } from '../hit.js';
import { step } from '../shared/frames.js';
import type { UnitSequence } from '../unit-script.js';

/** Her walk, in world units per second. */
const WALK_SPEED = 54;

/** She swings the handbag from this close, in world units. */
const SWING_FROM = 56;

/** In percent: after a stride out of reach she stops and throws a shoe. */
const THROW_PERCENT = 20;

/** She throws only from farther than this, in world units, and from where she can be seen. */
const THROW_FROM = 110;
const THROW_WITHIN = 220;

/** Whenever she sets off she fixes her hair first. */
const COMPOSURE_MS = 667;

/** Strides she steps back after a swing. */
const BACK_AWAY_STRIDES = 2;

/**
 * One of the pimp's girls. She walks up and swings her handbag, and from afar throws a shoe (she
 * has the other one). She works for him only while he is standing: when he goes down she walks off.
 * Her pictures are stand-ins: Granny's drawings in pink.
 */
export const streetGirl = enemy({
  name: 'street-girl',
  companions: [stiletto],
  poses: {
    WalkLongStride: {
      frames: [{ picture: 'walk-heel-lift', offsetX: -1 }],
      hurt: { near: 16, far: 36, floor: 10, ceiling: 64 },
      bearing: 11,
    },
    WalkFeetTogether: {
      frames: [{ picture: 'walk-foot-passing', offsetX: -1 }],
      hurt: { near: 18, far: 36, floor: 10, ceiling: 64 },
      bearing: 12,
    },
    WalkReturnStride: {
      frames: [{ picture: 'walk-heel-lift', offsetX: -1 }],
      anchor: 48,
      hurt: { near: 16, far: 36, floor: 10, ceiling: 64 },
      bearing: 11,
      picture: 'WalkLongStride',
    },
    WalkReturnFeetTogether: {
      frames: [{ picture: 'walk-foot-passing', offsetX: -1 }],
      anchor: 48,
      hurt: { near: 18, far: 36, floor: 10, ceiling: 64 },
      bearing: 12,
      picture: 'WalkFeetTogether',
    },
    RecoilHunched: {
      frames: ['recoil-knee-up'],
      anchor: 40,
      hurt: { near: 14, far: 38, floor: 10, ceiling: 64 },
      bearing: 8,
    },
    KnockdownFaceDown: {
      frames: ['knockdown-settle'],
      hurt: { near: 26, far: 40, floor: 10, ceiling: 40 },
    },
    // Still hit where she lay: only the drawing has started to rise.
    GettingUp: { hurt: { near: 26, far: 40, floor: 10, ceiling: 40 }, bearing: 2 },
    KnockbackSeated: {
      frames: ['knockback-legs-forward'],
      hurt: { near: 26, far: 40, floor: 10, ceiling: 50 },
    },
    SlamHeadOnly: {
      frames: ['slam-head-lowered'],
      hurt: { near: 0, far: 0, floor: 0, ceiling: 0 },
      bearing: 14,
    },
    HandbagRaised: {
      frames: ['handbag-raised-high'],
      hurt: { near: 14, far: 38, floor: 10, ceiling: 64 },
    },
    HandbagDown: {
      frames: ['handbag-down-follow'],
      hurt: { near: 14, far: 38, floor: 10, ceiling: 64 },
      bearing: 8,
    },
  },
  reactions: {
    stance: 'WalkLongStride',
    walkSecond: 'WalkFeetTogether',
    walkThird: 'WalkReturnStride',
    walkFourth: 'WalkReturnFeetTogether',
    recoil: 'RecoilHunched',
    grounded: 'KnockdownFaceDown',
    gettingUp: 'GettingUp',
    reel: 'KnockbackSeated',
    head: 'SlamHeadOnly',
  },
  pictureOptions: { common: { anchor: 48 } },
  enters: {
    right: { health: 3 },
    left: { health: 3 },
  },
  hits: {
    handbag: hit(Impact.Combination, { height: 40, near: 20, far: 80, damage: 1 }),
  },
  unit: ({ poses, hits }) =>
    fighter((base) => {
      const crew = base.game.shared(pimpCrew);
      /** The pimps already down when she arrived: those were not hers. */
      const downsOnArrival = crew.downs;
      const starts: Starts = {
        [SpawnBehavior.Default]: () => actor.approach(),
      };
      const actor = Object.assign(base, {
        starts,

        *whenTimedOut(): UnitSequence {
          yield* fourFrameExit(actor);
        },

        *approach(): UnitSequence {
          actor.face('partner');
          yield actor.presentFrame(
            step(poses.WalkLongStride, { milliseconds: COMPOSURE_MS, stop: true }),
          );

          for (;;) {
            if (crew.downs !== downsOnArrival) {
              // Nobody is paying her to stay.
              actor.state.timeout.passed = true;
            }

            actor.face('partner');

            const distance = actor.horizontalPlayerDistance();

            if (distance < SWING_FROM) {
              yield* actor.swingHandbag();
              yield* actor.backAway();
            } else if (
              distance > THROW_FROM &&
              distance < THROW_WITHIN &&
              actor.chance(THROW_PERCENT)
            ) {
              yield* actor.throwShoe();
            } else {
              yield* actor.stride();
            }
          }
        },

        *stride(): UnitSequence {
          yield actor.presentFrame(
            step(poses.WalkLongStride, { milliseconds: 167, unitsPerSecond: WALK_SPEED }),
          );
          yield actor.presentFrame(step(poses.WalkFeetTogether, { milliseconds: 167 }));
        },

        *swingHandbag(): UnitSequence {
          yield actor.presentFrame(step(poses.HandbagRaised, { milliseconds: 222, stop: true }));
          actor.setInterruption(Interruption.ByHitsOnly);
          actor.sound(grannyTurn, 'the girl swings her handbag');
          actor.strike(hits.handbag);
          yield actor.presentFrame(step(poses.HandbagDown, { milliseconds: 222 }));
          actor.setInterruption(Interruption.ByAnything);
        },

        *backAway(): UnitSequence {
          actor.face('reverse');

          const strides = actor.countedPasses(BACK_AWAY_STRIDES);

          do {
            yield* actor.stride();
          } while (strides.another());
        },

        /** A street with a prop in it keeps the shoe on her foot. */
        *throwShoe(): UnitSequence {
          yield actor.presentFrame(step(poses.HandbagRaised, { milliseconds: 222, stop: true }));

          const thrown = actor.launch({
            kind: stiletto.name,
            behavior: SpawnBehavior.Default,
            xOffset: 10,
            yOffset: 45,
            inheritFacing: true,
          });

          if (thrown) {
            actor.sound(grannyProjectile, 'the girl throws her shoe');
          }

          yield actor.presentFrame(step(poses.HandbagDown, { milliseconds: 222 }));
        },
      });

      return actor;
    }),
});
