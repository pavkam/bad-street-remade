import { Interruption, type UnitState } from '../state.js';
import { gumPop, handbag, shoeWhistle } from '../../sounds/index.js';
import { SpawnBehavior, type Starts } from '../action.js';
import { Impact } from '../impact.js';
import { stiletto } from '../projectiles/stiletto.js';
import { fourFrameExit } from './walks.js';
import { fighter } from './fighter.js';
import { enemy } from '../declaration.js';
import { hit } from '../hit.js';
import { step } from '../shared/frames.js';
import type { UnitSequence } from '../unit-script.js';
import grin from '../../../assets/graphics/hud/street-girl-grin.png';
import gag from '../../../assets/graphics/hud/street-girl-idle.png';
import ouch from '../../../assets/graphics/hud/street-girl-ouch.png';

/** Her walk, in world units per second. */
const WALK_SPEED = 54;

/** She swings the handbag from this close, in world units. */
const SWING_FROM = 56;

/** She blows her gum from this close, in world units, and it bursts in the face of whoever is this near. */
const GUM_FROM = 72;

/** In percent: close enough for either, she blows gum and does not swing the handbag. */
const GUM_PERCENT = 55;

/** How long she chews, how long the bubble is small, how long it is big, how long the shreds hang. */
const GUM_CHEW_MS = 333;
const GUM_SMALL_MS = 278;
const GUM_BIG_MS = 389;
const GUM_POP_MS = 444;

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
 * The pimp and his girls: how many pimps have gone down in this game. A girl who sees the number
 * rise walks off, for she works for nobody who is on the floor.
 */
export function pimpCrew(): { downs: number; girls: UnitState[] } {
  return { downs: 0, girls: [] };
}

/**
 * One of the pimp's girls. She walks up and swings her handbag, or blows a bubble of gum as big as
 * her head that bursts in the player's face, and from afar throws a shoe (she has the other one). She works for him only while he is standing: when he goes down she walks off.
 * Her pictures are stand-ins: Granny's drawings in pink.
 */
export const streetGirl = enemy({
  name: 'street-girl',
  portrait: { rest: grin, idle: gag, dazed: ouch },
  lines: {
    jumpedOver: ['wha'],
    defeated: ['rude'],
    hurt: ['rude', 'ow'],
    gloat: ['ha'],
    arrive: ['meh'],
    banter: ['meh', 'hmph'],
  },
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
    GumChew: { hurt: { near: 14, far: 38, floor: 10, ceiling: 64 } },
    GumSmall: { hurt: { near: 14, far: 38, floor: 10, ceiling: 64 } },
    GumBig: { hurt: { near: 14, far: 38, floor: 10, ceiling: 64 } },
    GumPop: { hurt: { near: 14, far: 38, floor: 10, ceiling: 64 }, bearing: 8 },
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
    /** A faceful of gum. */
    gum: hit(Impact.Combination, { height: 48, near: 20, far: 84, damage: 1 }),
  },
  unit: ({ poses, hits }) =>
    fighter((base) => {
      const crew = base.game.shared(pimpCrew);
      /** The pimps already down when she arrived: those were not hers. */
      const downsOnArrival = crew.downs;

      crew.girls.push(base.state);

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

            if (distance < GUM_FROM && actor.chance(GUM_PERCENT)) {
              yield* actor.blowGum();
              yield* actor.backAway();
            } else if (distance < SWING_FROM) {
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
          actor.sound(handbag, 'the girl swings her handbag');
          actor.strike(hits.handbag);
          yield actor.presentFrame(step(poses.HandbagDown, { milliseconds: 222 }));
          actor.setInterruption(Interruption.ByAnything);
        },

        /**
         * She chews, blows a small bubble and then a huge one, and it bursts: in the face of a player
         * who stood and watched, and on her own nose either way. Hit her while it swells and it never
         * bursts at all.
         */
        *blowGum(): UnitSequence {
          yield actor.presentFrame(step(poses.GumChew, { milliseconds: GUM_CHEW_MS, stop: true }));
          yield actor.presentFrame(
            step(poses.GumSmall, { milliseconds: GUM_SMALL_MS, stop: true }),
          );
          yield actor.presentFrame(step(poses.GumBig, { milliseconds: GUM_BIG_MS, stop: true }));
          actor.setInterruption(Interruption.ByHitsOnly);
          actor.sound(gumPop, "the girl's gum bursts");
          actor.strike(hits.gum);
          yield actor.presentFrame(step(poses.GumPop, { milliseconds: GUM_POP_MS, stop: true }));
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
            actor.sound(shoeWhistle, 'the girl throws her shoe');
          }

          yield actor.presentFrame(step(poses.HandbagDown, { milliseconds: 222 }));
        },
      });

      return actor;
    }),
});
