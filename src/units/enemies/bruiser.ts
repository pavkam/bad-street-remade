import { Interruption } from '../state.js';
import { type ActionSelection, responses, SpawnBehavior, type Starts } from '../action.js';
import { UnitSignal } from '../signal.js';
import { Impact } from '../impact.js';
import { fighter } from './fighter.js';
import { enemy } from '../declaration.js';
import { hit } from '../hit.js';
import { Band, body, Span } from '../shared/bodies.js';
import { step } from '../shared/frames.js';
import { bellyBump } from '../../sounds/index.js';
import type { UnitSequence } from '../unit-script.js';
import grin from '../../../assets/graphics/hud/bruiser-grin.png';
import gag from '../../../assets/graphics/hud/bruiser-idle.png';
import ouch from '../../../assets/graphics/hud/bruiser-ouch.png';

const BUMPS = 3;

/** Walk in from the right, charge, bump with the belly and back away. */
export const bruiser = enemy({
  name: 'bruiser',
  portrait: { rest: grin, idle: gag, dazed: ouch },
  lines: {
    jumpedOver: ['huh'],
    defeated: ['ugh'],
    hurt: ['ugh', 'grr'],
    gloat: ['ha'],
    arrive: ['oi', 'grr'],
    banter: ['grr', 'oi', 'hmph'],
  },
  attributes: { health: 5, tooHeavyToLift: true },
  enters: { right: {} },
  poses: {
    WalkLongStride: {
      frames: [{ picture: 'walk-heel-lift', offsetX: -1, extraHeight: 1 }],
      bearing: 3,
    },
    WalkFeetTogether: { frames: ['walk-foot-passing'], bearing: 5 },
    WalkFrontFootRaised: { frames: [{ picture: 'walk-heel-down', offsetX: 1 }], bearing: 3 },
    WalkKneesBent: { frames: [{ picture: 'walk-knee-through', offsetX: 1 }], bearing: 4 },
    BellyChargeWindup: { frames: ['belly-charge-lean'] },
    KnockdownFaceDown: { frames: ['knockdown-settle'], hurt: body(Span.broad, Band.low) },
    // Still hit where he lay: only the drawing has started to rise.
    GettingUp: { hurt: body(Span.broad, Band.low) },
    BellyChargeImpact: { frames: [{ picture: 'belly-charge-follow-through', offsetX: -2 }] },
  },
  reactions: {
    stance: 'WalkLongStride',
    walkSecond: 'WalkFeetTogether',
    walkThird: 'WalkFrontFootRaised',
    recoil: 'BellyChargeWindup',
    grounded: 'KnockdownFaceDown',
    gettingUp: 'GettingUp',
    reel: 'BellyChargeImpact',
  },
  pictureOptions: { common: { anchor: 48, hurt: body(Span.broad, Band.standing) } },
  hits: {
    belly: hit(Impact.Linked, { height: 40, near: 24, far: 50 }),
  },
  unit: ({ poses, hits }) =>
    fighter((base) => {
      const starts: Starts = {
        [SpawnBehavior.Default]: () => actor.approach(),
      };
      const actor = Object.assign(base, {
        starts,

        answerToSignal: responses(base.answerToSignal, {
          [UnitSignal.ThrowRelease]: (): ActionSelection =>
            actor.select(() => actor.retreat(), 'signal:ThrowRelease'),
        }),

        *approach(): UnitSequence {
          actor.face('partner');
          actor.react('interruptible', {
            when: () => actor.isPlayerWithinStageReach(),
            play: () => actor.bump(),
          });

          for (;;) {
            yield* actor.walk();
          }
        },

        *walk(): UnitSequence {
          yield actor.presentFrame(
            step(poses.WalkLongStride, { milliseconds: 111, ground: true, unitsPerSecond: 81 }),
          );
          yield actor.presentFrame(step(poses.WalkFeetTogether, { milliseconds: 111 }));
          yield actor.presentFrame(step(poses.WalkFrontFootRaised, { milliseconds: 111 }));
          yield actor.presentFrame(step(poses.WalkKneesBent, { milliseconds: 111 }));
        },

        *bump(): UnitSequence {
          yield actor.presentFrame(
            step(poses.BellyChargeWindup, { milliseconds: 222, unitsPerSecond: 108 }),
          );
          actor.setInterruption(Interruption.ByHitsOnly);

          const bumps = actor.countedPasses(BUMPS);

          actor.sound(bellyBump, 'the bruiser bumps with his belly');

          do {
            yield actor.presentFrame(step(poses.BellyChargeImpact));
            actor.strike(hits.belly);
          } while (bumps.another());

          actor.setInterruption(Interruption.ByAnything);
          actor.face('partner');
          actor.face('reverse');
          yield* actor.walk();
          yield* actor.walk();
          yield actor.refresh();
        },

        *retreat(): UnitSequence {
          actor.setInterruption(Interruption.ByHitsOnly);
          actor.face('partner');
          actor.face('reverse');
          yield* actor.walk();
          actor.setInterruption(Interruption.ByAnything);
          yield actor.refresh();
        },
      });

      return actor;
    }),
});
