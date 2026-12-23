import type { Unit } from '../unit.js';
import { speechBubble } from '../props/speech-bubble.js';
import type { BlowPrice } from './index.js';
import { bulldogBark, dogClaws, dogLeap, dogPaws } from '../../sounds/index.js';
import { type ActionSelection, responses, SpawnBehavior, type Starts } from '../action.js';
import { Impact } from '../impact.js';
import { fighter } from './fighter.js';
import { enemy } from '../declaration.js';
import { hit } from '../hit.js';
import { knockedBack } from './reactions/knockback.js';
import { Band, body, Span } from '../shared/bodies.js';
import { hop, step } from '../shared/frames.js';
import type { UnitSequence } from '../unit-script.js';
import { STRIDE, walkOffLeft } from './walks.js';
import grin from '../../../assets/graphics/hud/bulldog-grin.png';
import gag from '../../../assets/graphics/hud/bulldog-pant.png';
import ouch from '../../../assets/graphics/hud/bulldog-ouch.png';

/** Every pose is hit in the same place; only the drawing differs. */
const BODY = { anchor: 48, hurt: body(Span.broad, Band.low) } as const;

/** How often, in percent, he skips the barking and the turning on the spot after a leap. */
const SKIP_BARK_PERCENT = 75;

const BARKS = 5;
const WOOFS = 2;

/** The kick that sends him away for good. */
const KICKED_AWAY: BlowPrice = { stamina: 3, score: 50 };

/** The leap's height gained in each frame: he rises, hangs at the top (0), then falls. */
// eslint-disable-next-line @typescript-eslint/no-magic-numbers -- heights, one per frame
const LEAP = [9, 7, 5, 1, 0, -1, -5, -7] as const;

/** What you say to him when you pick him up. It rises slower than the others. */
export const niceDog = speechBubble(
  'nice-dog-bubble',
  { BubbleNiceDog: 'bulldog/bubble-nice-dog' },
  { rise: { milliseconds: 111, shift: 1 } },
);

/** The bulldog trots in from the left edge, bites, and gives up after a while. */
export const bulldog = enemy({
  name: 'bulldog',
  portrait: { panting: true, rest: grin, idle: gag, dazed: ouch },
  lines: {
    jumpedOver: ['woof', 'confused'],
    defeated: ['woof'],
    hurt: ['woof', 'ow'],
    gloat: ['woof', 'grr'],
    arrive: ['woof', 'grr'],
    banter: ['woof', 'grr', 'confused'],
  },
  companions: [niceDog],
  // Kicked dirt goes over a dog's head, even one in the air.
  attributes: { health: 5, timeoutMilliseconds: 26667, unanswered: [Impact.Dust] },
  poses: {
    HopCrouched: { frames: [{ picture: 'hop-push-off', offsetX: 1 }], ...BODY, bearing: 4 },
    HopUpright: { frames: ['hop-feet-tucked'], ...BODY, bearing: 5 },
    // Between barks he stands, so he has no drawing with his paws off the street.
    StandUpright: { ...BODY, bearing: 5, picture: 'HopUpright' },
    WalkCrouched: {
      frames: [{ picture: 'hop-push-off', offsetX: 1 }],
      ...BODY,
      bearing: 4,
      picture: 'HopCrouched',
    },
    WalkUpright: { frames: ['hop-feet-tucked'], ...BODY, bearing: 5, picture: 'HopUpright' },
    LeapingBite: { frames: ['bite-paws-up'], ...BODY, bearing: 4 },
    KnockdownOnBack: { frames: ['knockdown-paws-up'], ...BODY, bearing: 2 },
    GettingUp: { ...BODY, bearing: 4 },
    BarkMouthOpen: { frames: [{ picture: 'bark-jaw-raised', offsetX: 2 }], ...BODY, bearing: 6 },
    TurnCrouched: { frames: ['turn-tail-raised'], ...BODY, bearing: 4 },
    TurnFacingFront: { frames: ['turn-head-tipped'], ...BODY, bearing: 4 },
    Hidden: { ...BODY, picture: null },
  },
  reactions: {
    stance: 'HopCrouched',
    walkSecond: 'HopUpright',
    walkThird: 'WalkCrouched',
    recoil: 'LeapingBite',
    grounded: 'KnockdownOnBack',
    gettingUp: 'GettingUp',
    reel: 'BarkMouthOpen',
    head: 'TurnFacingFront',
  },
  enters: { left: {} },
  /** Trots up to the player, leaps and bites; now and then he stops to bark. */
  hits: {
    /** Bitten by the leaping bulldog. */
    bite: hit(Impact.Combination, { height: 26, near: 14, far: 40, damage: 3 }),
  },
  unit: ({ poses, hits }) =>
    fighter((base) => {
      const starts: Starts = {
        [SpawnBehavior.Default]: () => actor.approach(),
      };
      const actor = Object.assign(base, {
        starts,

        /** The balloon follows the holder's position and faces right. */
        whenGrabbed(holder: Unit): void {
          holder.launch({
            kind: niceDog.name,
            behavior: SpawnBehavior.Default,
            xOffset: 24,
            yOffset: -1,
            inheritFacing: false,
          });
        },

        /** He cannot be lifted, and a knockback sends him away for good. */
        answerToImpact: responses(base.answerToImpact, {
          [Impact.Lift]: () => undefined,
          [Impact.Knockback]: (): ActionSelection =>
            actor.reaction(() => actor.timeoutKnockback(), 'impact:Knockback'),
        }),

        *timeoutKnockback(): UnitSequence {
          actor.timeOut();
          actor.payBlow(KICKED_AWAY);
          actor.face('attacker');
          yield* knockedBack(actor);
        },

        timeOut(): void {
          actor.state.timeout.passed = true;
        },

        *approach(): UnitSequence {
          actor.react('interruptible', {
            when: () => actor.isPlayerWithinStageReach(),
            play: () => actor.nearAttack(),
          });

          for (;;) {
            yield* actor.hop();
            actor.face('partner');
          }
        },

        /** Off the pavement, and back on it. Out of view he makes no sound. */
        pushOff(): void {
          if (actor.isInView()) {
            actor.sound(dogClaws, 'the bulldog pushes off');
          }
        },

        touchDown(): void {
          if (actor.isInView()) {
            actor.sound(dogPaws, 'trotting paws');
          }
        },

        /** He trots off as he came, on the strides that every enemy leaves with. */
        *whenTimedOut(): UnitSequence {
          const [stand, off, down] = STRIDE;

          yield* walkOffLeft(actor, function* () {
            yield actor.presentFrame(stand);
            actor.pushOff();
            yield actor.presentFrame(off);
            actor.touchDown();
            yield actor.presentFrame(down);
          });
        },

        *hop(): UnitSequence {
          actor.face('forward');
          yield actor.presentFrame(
            step(poses.HopCrouched, { milliseconds: 111, unitsPerSecond: 81 }),
          );
          actor.pushOff();
          yield* actor.presentFrames(hop([2, 1]).map((shift) => step(poses.HopUpright, { shift })));
          actor.touchDown();
          yield actor.presentFrame(step(poses.HopCrouched, { milliseconds: 111 }));
        },

        *nearAttack(): UnitSequence {
          yield actor.presentFrame(step(poses.HopUpright, { ground: true }));
          yield* actor.leapAttack();

          if (!actor.chance(SKIP_BARK_PERCENT)) {
            yield* actor.soundAttack();
            yield* actor.standingAttack();
            yield* actor.standingAttack();
          }

          yield actor.refresh();
        },

        *leapAttack(): UnitSequence {
          if (actor.isInView()) {
            actor.sound(dogLeap, 'the bulldog leaps');
          }

          yield actor.presentFrame(step(poses.LeapingBite, { shift: 11, unitsPerSecond: 135 }));
          actor.biteInFlight();
          yield* actor.presentFrames(LEAP.map((shift) => step(poses.LeapingBite, { shift })));
          actor.stopReaction('interruptible');
          yield actor.presentFrame(step(poses.HopCrouched, { shift: -11 }));

          if (actor.isInView()) {
            actor.sound(dogPaws, 'landing paws');
          }

          yield actor.presentFrame(step(poses.HopCrouched, { milliseconds: 167, shift: -9 }));
        },

        /** Each frame of the leap tries to bite; the leap goes on where it was when nothing is in reach. */
        biteInFlight(): void {
          actor.react('interruptible', {
            when: () => true,
            play: () => actor.linkedAttack(),
            setAside: true,
          });
        },

        *linkedAttack(): UnitSequence {
          if (!actor.strike(hits.bite)) {
            actor.biteInFlight();
            yield actor.resume();

            return;
          }

          yield actor.presentFrame(step(poses.HopCrouched, { ground: true }));
          actor.face('reverse');
          yield* actor.hop();
          yield* actor.hop();
          yield actor.refresh();
        },

        *soundAttack(): UnitSequence {
          const barks = actor.countedPasses(BARKS);

          do {
            actor.sound(bulldogBark, 'the bulldog barks');

            // Each bark is two woofs, a fifth of a second apart, and his mouth is open for both.
            for (let woof = 0; woof < WOOFS; woof++) {
              yield actor.presentFrame(
                step(poses.BarkMouthOpen, { milliseconds: 111, stop: true }),
              );
              yield actor.presentFrame(step(poses.StandUpright));
            }
          } while (barks.another());
        },

        /** Turns on the spot: scoots one way, looks up, scoots back. */
        *standingAttack(): UnitSequence {
          const turn = step(poses.TurnCrouched, { milliseconds: 111, stop: true });
          const scoot = [
            step(poses.HopCrouched, { milliseconds: 111, unitsPerSecond: 27 }),
            step(poses.HopUpright, { milliseconds: 111 }),
          ];

          yield actor.presentFrame(turn);
          actor.face('reverse');
          yield* actor.presentFrames(scoot);
          yield actor.presentFrame(step(poses.TurnFacingFront, { milliseconds: 111, stop: true }));
          actor.face('reverse');
          yield* actor.presentFrames(scoot);
          yield actor.presentFrame(turn);
          actor.face('reverse');
        },
      });

      return actor;
    }),
});
