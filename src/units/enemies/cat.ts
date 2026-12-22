import type { Unit } from '../unit.js';
import type { UnitState } from '../state.js';
import type { BlowPrice } from './index.js';
import { bulldogAttack } from '../../sounds/index.js';
import { type ActionSelection, responses, SpawnBehavior, type Starts } from '../action.js';
import { Impact } from '../impact.js';
import { fighter } from './fighter.js';
import { enemy } from '../declaration.js';
import { hit } from '../hit.js';
import { Band, body, Span } from '../shared/bodies.js';
import { hop, step } from '../shared/frames.js';
import type { UnitSequence } from '../unit-script.js';

/** Every pose is hit in the same place; only the drawing differs. */
const BODY = { anchor: 48, hurt: body(Span.broad, Band.low) } as const;

/** What the player scores for catching the cat with the low grab, when nobody has hit it or its lady. */
const CAUGHT_POINTS = 1000;

/** Its run, in world units per second: quicker than the bulldog. */
const RUN_SPEED = 108;

/** The leap's height gained in each frame: it goes for the face, so it rises higher than a bulldog. */
// eslint-disable-next-line @typescript-eslint/no-magic-numbers -- heights, one per frame
const LEAP = [12, 10, 7, 2, 0, -2, -7, -10] as const;

/**
 * The runaway cat and the lady after it: which cat is loose, whether it has been caught, and whether
 * the player has hit either of them. One chase is on the street at a time.
 */
export function catChase(): { cat: UnitState | undefined; caught: boolean; touched: boolean } {
  return { cat: undefined, caught: false, touched: false };
}

/**
 * The cat has got away from its lady and takes it out on the player: it runs up and leaps at his
 * face. It is nobody to hit. The low grab catches it, and a caught cat goes home. Its pictures are
 * stand-ins: the Bulldog's drawings in ginger.
 */
export const cat = enemy({
  name: 'cat',
  // Too low and too quick for kicked dirt, on the ground or in the air.
  attributes: { health: 2, timeoutMilliseconds: 26667, unanswered: [Impact.Dust] },
  poses: {
    HopCrouched: { frames: [{ picture: 'hop-push-off', offsetX: 1 }], ...BODY, bearing: 4 },
    HopUpright: { frames: ['hop-feet-tucked'], ...BODY, bearing: 5 },
    WalkCrouched: {
      frames: [{ picture: 'hop-push-off', offsetX: 1 }],
      ...BODY,
      bearing: 4,
      picture: 'HopCrouched',
    },
    LeapingBite: { frames: ['bite-paws-up'], ...BODY, bearing: 4 },
    KnockdownOnBack: { frames: ['knockdown-paws-up'], ...BODY, bearing: 2 },
    GettingUp: { ...BODY, bearing: 4 },
    BarkMouthOpen: { frames: [{ picture: 'bark-jaw-raised', offsetX: 2 }], ...BODY, bearing: 6 },
    TurnFacingFront: { frames: ['turn-head-tipped'], ...BODY, bearing: 4 },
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
  enters: { right: {} },
  hits: {
    /** Claws in the face. */
    scratch: hit(Impact.Combination, { height: 44, near: 14, far: 40, damage: 1 }),
  },
  unit: ({ poses, hits }) =>
    fighter((base) => {
      const chase = base.game.shared(catChase);
      const starts: Starts = {
        [SpawnBehavior.Default]: () => actor.approach(),
      };
      const actor = Object.assign(base, {
        starts,

        /** Caught: it goes home, and the player is paid if nobody was hit. */
        whenGrabbed(_holder: Unit): void {
          if (chase.caught) {
            return;
          }

          chase.caught = true;
          actor.state.timeout.passed = true;

          if (!chase.touched) {
            actor.award(CAUGHT_POINTS);
          }
        },

        /** It is nobody to hit: a blow scores the player nothing, and costs him what catching it pays. */
        payBlow({ stamina }: BlowPrice): void {
          chase.touched = true;
          actor.loseStamina(stamina);
        },

        /** It cannot be lifted. */
        answerToImpact: responses(base.answerToImpact, {
          [Impact.Lift]: (): ActionSelection | undefined => undefined,
        }),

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

        *hop(): UnitSequence {
          actor.face('forward');
          yield actor.presentFrame(
            step(poses.HopCrouched, { milliseconds: 111, unitsPerSecond: RUN_SPEED }),
          );
          yield* actor.presentFrames(hop([2, 1]).map((shift) => step(poses.HopUpright, { shift })));
          yield actor.presentFrame(step(poses.HopCrouched, { milliseconds: 111 }));
        },

        *nearAttack(): UnitSequence {
          yield actor.presentFrame(step(poses.HopUpright, { ground: true }));
          yield* actor.leapAttack();
          yield actor.refresh();
        },

        *leapAttack(): UnitSequence {
          actor.sound(bulldogAttack, 'the cat yowls');
          yield actor.presentFrame(step(poses.LeapingBite, { shift: 14, unitsPerSecond: 135 }));
          actor.scratchInFlight();
          yield* actor.presentFrames(LEAP.map((shift) => step(poses.LeapingBite, { shift })));
          actor.stopReaction('interruptible');
          yield actor.presentFrame(step(poses.HopCrouched, { shift: -14 }));
          yield actor.presentFrame(step(poses.HopCrouched, { milliseconds: 167, shift: -12 }));
        },

        /** Each frame of the leap tries to scratch; the leap goes on where it was when nothing is in reach. */
        scratchInFlight(): void {
          actor.react('interruptible', {
            when: () => true,
            play: () => actor.linkedAttack(),
            setAside: true,
          });
        },

        *linkedAttack(): UnitSequence {
          if (!actor.strike(hits.scratch)) {
            actor.scratchInFlight();
            yield actor.resume();

            return;
          }

          yield actor.presentFrame(step(poses.HopCrouched, { ground: true }));
          actor.face('reverse');
          yield* actor.hop();
          yield* actor.hop();
          yield actor.refresh();
        },
      });

      chase.cat = actor.state;
      chase.caught = false;
      chase.touched = false;

      return actor;
    }),
});
