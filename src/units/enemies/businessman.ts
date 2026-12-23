import { Interruption } from '../state.js';
import { briefcase, phoneRing } from '../../sounds/index.js';
import { SpawnBehavior, type Starts } from '../action.js';
import { Impact } from '../impact.js';
import { brickPhone } from '../projectiles/brick-phone.js';
import { standardWalk } from './walks.js';
import { fighter } from './fighter.js';
import { enemy } from '../declaration.js';
import { hit } from '../hit.js';
import { Band } from '../shared/bodies.js';
import { step } from '../shared/frames.js';
import type { UnitSequence } from '../unit-script.js';
import grin from '../../../assets/graphics/hud/businessman-grin.png';
import gag from '../../../assets/graphics/hud/businessman-idle.png';
import ouch from '../../../assets/graphics/hud/businessman-ouch.png';

// His choices, in percent.
/** After a stride out of the briefcase's reach he stops and throws his phone. */
const THROW_PERCENT = 20;

/** He throws only from farther than this, in world units: closer, the briefcase is quicker. */
const THROW_FROM = 110;

/** And from no farther than this: he has to see who he is throwing at. */
const THROW_WITHIN = 220;

/** He swings from this close, in world units. The briefcase reaches a little farther. */
const SWING_FROM = 56;

/** Whenever he sets off (walking in, or back on his feet) he straightens his tie first. */
const COMPOSURE_MS = 667;

/** Strides he backs away after a swing, to line up the next one. */
const BACK_AWAY_STRIDES = 2;

/**
 * The businessman never hangs up. He walks at the player with the phone at his ear, swings the
 * briefcase when the player is within reach, and from afar sometimes throws the phone instead (he
 * has another one). His pictures are stand-ins: the Thug's drawings in a brown suit.
 */
export const businessman = enemy({
  name: 'businessman',
  portrait: { rest: grin, idle: gag, dazed: ouch },
  lines: {
    jumpedOver: ['wha', 'rude'],
    defeated: ['nope'],
    hurt: ['rude', 'yikes'],
    gloat: ['ha', 'meh'],
    arrive: ['hmph'],
    banter: ['hmph', 'meh', 'nope'],
  },
  attributes: { health: 4 },
  enters: { right: {} },
  companions: [brickPhone],
  poses: {
    WalkLongStride: {
      frames: ['walk-heel-lift'],
      hurt: { near: 12, far: 26, ...Band.standing },
    },
    WalkFeetTogether: { frames: [{ picture: 'walk-foot-passing', offsetX: -1 }], bearing: 7 },
    WalkFrontFootRaised: { frames: [{ picture: 'walk-heel-down', offsetX: -2 }], bearing: 4 },
    RecoilKneeRaised: {
      frames: ['recoil-head-back'],
      anchor: 48,
      hurt: { near: 20, far: 38, floor: 24, ceiling: 74 },
    },
    KnockdownFaceDown: {
      frames: ['knockdown-settle'],
      anchor: 48,
      hurt: { near: 8, far: 38, floor: 4, ceiling: 26 },
    },
    // Still hit where he lay: only the drawing has started to rise.
    GettingUp: { anchor: 48, hurt: { near: 8, far: 38, floor: 4, ceiling: 26 } },
    KnockbackSeated: {
      frames: ['knockback-feet-together'],
      anchor: 36,
      hurt: { near: 10, far: 24, floor: 24, ceiling: 74 },
    },
    SlamHeadOnly: {
      frames: ['slam-head-lowered'],
      hurt: { near: 6, far: 20, floor: 4, ceiling: 32 },
    },
    BriefcaseWindup: { frames: ['briefcase-overhead'] },
    BriefcaseSwing: { frames: ['briefcase-retract'], bearing: 4 },
    PhoneDrawBack: {
      frames: [{ picture: 'phone-wind', offsetX: -3 }],
      hurt: { near: 8, far: 22, floor: 24, ceiling: 72 },
    },
    PhoneThrow: { frames: ['phone-release'] },
  },
  reactions: {
    stance: 'WalkLongStride',
    walkSecond: 'WalkFeetTogether',
    walkThird: 'WalkFrontFootRaised',
    recoil: 'RecoilKneeRaised',
    grounded: 'KnockdownFaceDown',
    gettingUp: 'GettingUp',
    reel: 'KnockbackSeated',
    head: 'SlamHeadOnly',
  },
  pictureOptions: { common: { anchor: 40, hurt: { near: 16, far: 26, ...Band.standing } } },
  /** The briefcase comes over his head and lands at chest height in front of him. */
  hits: {
    briefcase: hit(Impact.Combination, { height: 40, near: 20, far: 80, damage: 2 }),
  },
  unit: ({ poses, hits }) =>
    fighter((base) => {
      const starts: Starts = {
        [SpawnBehavior.Default]: () => actor.approach(),
      };
      const actor = Object.assign(base, {
        starts,

        /** Each stride he looks where the player is: within reach he swings, from afar he may throw. */
        *approach(): UnitSequence {
          actor.face('partner');
          yield actor.presentFrame(
            step(poses.WalkLongStride, { milliseconds: COMPOSURE_MS, stop: true }),
          );

          for (;;) {
            actor.face('partner');

            const distance = actor.horizontalPlayerDistance();

            if (distance < SWING_FROM) {
              yield* actor.swingBriefcase();
              yield* actor.backAway();
            } else if (
              distance > THROW_FROM &&
              distance < THROW_WITHIN &&
              actor.chance(THROW_PERCENT)
            ) {
              yield* actor.throwPhone();
            } else {
              yield* standardWalk(actor);
            }
          }
        },

        *swingBriefcase(): UnitSequence {
          yield actor.presentFrame(step(poses.BriefcaseWindup, { milliseconds: 222, stop: true }));
          actor.setInterruption(Interruption.ByHitsOnly);
          actor.sound(briefcase, 'the businessman swings his briefcase');
          actor.strike(hits.briefcase);
          yield actor.presentFrame(step(poses.BriefcaseSwing, { milliseconds: 222 }));
          actor.setInterruption(Interruption.ByAnything);
        },

        /** He steps back to line up the next swing. */
        *backAway(): UnitSequence {
          actor.face('reverse');

          const strides = actor.countedPasses(BACK_AWAY_STRIDES);

          do {
            yield* standardWalk(actor);
          } while (strides.another());
        },

        /** The throw is part of the walk: he winds up, lets go and walks on. A street with a prop in it keeps the phone in his hand. */
        *throwPhone(): UnitSequence {
          yield actor.presentFrame(step(poses.PhoneDrawBack, { milliseconds: 222, stop: true }));

          const thrown = actor.launch({
            kind: brickPhone.name,
            behavior: SpawnBehavior.Default,
            xOffset: 10,
            yOffset: 45,
            inheritFacing: true,
          });

          if (thrown) {
            actor.sound(phoneRing, 'the businessman throws his phone');
          }

          yield actor.presentFrame(step(poses.PhoneThrow, { milliseconds: 222 }));
        },
      });

      return actor;
    }),
});
