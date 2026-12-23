import { speechBubble } from '../props/speech-bubble.js';
import type { BlowPrice } from './index.js';
import { cat, catChase } from './cat.js';
import { hasCatOnFace } from '../player.js';
import { SpawnBehavior, type Starts } from '../action.js';
import { fourFrameExit } from './walks.js';
import { fighter } from './fighter.js';
import { Facing } from '../facing.js';
import { OFFSCREEN_SPLIT_X, type Side, worldCoordinate, WorldView } from '../../geometry.js';
import { Impact } from '../impact.js';
import { enemy } from '../declaration.js';
import { step } from '../shared/frames.js';
import { kittyCall } from '../../sounds/index.js';
import type { Unit } from '../unit.js';
import type { UnitSequence } from '../unit-script.js';
import grin from '../../../assets/graphics/hud/cat-lady-grin.png';
import gag from '../../../assets/graphics/hud/cat-lady-idle.png';
import ouch from '../../../assets/graphics/hud/cat-lady-ouch.png';

/** Her trot after the cat, in world units per second. */
const CHASE_SPEED = 54;

/** She makes a grab for the cat from this close, in world units. */
const GRAB_FROM = 30;

/** Her hands close on a cat this close to her, in world units: it has run into her. */
const CATCH_FROM = 14;

/** Coming from the right, her words hang over her head and stay on the street while she is at its edge. */
const WORDS_OFFSET = -40;

/** What the player scores when she leaves and neither she nor her cat was hit. */
const LEFT_IN_PEACE_POINTS = 500;

/** How far a place is from her, in world units, and on which side. */
interface Way {
  readonly distance: number;
  readonly side: Side;
}

export const hereKitty = speechBubble('here-kitty-bubble', {
  BubbleHereKitty: 'cat-lady/bubble-here-kitty',
});

/**
 * The cat lady wants her cat back. She trots after it wherever it goes, grabs for it and misses, and
 * harms nobody, until it runs right into her: then she has it and carries it home. She calls it as she
 * comes on. She is nobody to hit: a blow on her scores nothing. When the cat is caught she goes home. Her pictures are stand-ins: Granny's drawings in purple.
 */
export const catLady = enemy({
  name: 'cat-lady',
  portrait: { rest: grin, idle: gag, dazed: ouch },
  lines: {
    jumpedOver: ['wha'],
    defeated: ['rude'],
    hurt: ['rude', 'yikes'],
    arrive: ['oi', 'yikes'],
    banter: ['oi', 'wha', 'yikes'],
  },
  companions: [hereKitty, cat],
  // She has eyes only for the cat: kicked dirt does not reach them.
  attributes: { unanswered: [Impact.Dust], bystander: true },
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
    // The cat is drawn into these: in her arms, its own picture is put away.
    CarryLongStride: {
      frames: [{ picture: 'carry-heel-lift', offsetX: -1 }],
      hurt: { near: 16, far: 36, floor: 10, ceiling: 64 },
      bearing: 11,
    },
    CarryFeetTogether: {
      frames: [{ picture: 'carry-foot-passing', offsetX: -1 }],
      hurt: { near: 18, far: 36, floor: 10, ceiling: 64 },
      bearing: 12,
    },
    GrabReach: {
      frames: ['grab-reach-high'],
      hurt: { near: 14, far: 38, floor: 10, ceiling: 64 },
    },
    GrabMiss: {
      frames: ['grab-miss-follow'],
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
    right: { health: 3, timeoutMilliseconds: 26667 },
    left: { health: 3, timeoutMilliseconds: 26667 },
  },
  unit: ({ poses }) =>
    fighter((base) => {
      const chase = base.game.shared(catChase);
      let called = false;
      /** The cat is in her arms. */
      let carrying = false;

      // One from an earlier street is no concern of hers, nor is what the player did to it.
      if (chase.cat === undefined || base.game.play.unitOf(chase.cat) === undefined) {
        Object.assign(chase, catChase());
      }

      const starts: Starts = {
        [SpawnBehavior.Default]: () => actor.chaseCat(),
      };
      const actor = Object.assign(base, {
        starts,

        /** She is nobody to hit: a blow scores the player nothing, and costs him what her thanks pay. */
        payBlow({ stamina }: BlowPrice): void {
          chase.touched = true;
          actor.loseStamina(stamina);
        },

        /** Being shoved to the floor is no peace either. */
        whenGrabbed(_holder: Unit): void {
          chase.touched = true;
        },

        /** She goes home. Left in peace, and her cat too, she is worth more than any thug. */
        *whenTimedOut(): UnitSequence {
          if (!chase.touched) {
            actor.award(LEFT_IN_PEACE_POINTS);
          }

          if (carrying) {
            yield* actor.carryHome();
          } else {
            yield* fourFrameExit(actor);
          }
        },

        /** With the cat in her arms she walks off the way everybody leaves, and takes it with her. */
        *carryHome(): UnitSequence {
          for (;;) {
            actor.face('left');
            actor.roamFreely();

            if (actor.isInExitBand()) {
              yield actor.remove();

              return;
            }

            yield actor.presentFrame(
              step(poses.CarryLongStride, { milliseconds: 167, unitsPerSecond: CHASE_SPEED }),
            );
            yield actor.presentFrame(step(poses.CarryFeetTogether, { milliseconds: 167 }));
          }
        },

        /** HERE KITTY! once, as soon as she is far enough on for the words to be read. */
        callCat(): void {
          if (called || !actor.isInView()) {
            return;
          }

          called = actor.launch({
            kind: hereKitty.name,
            behavior: SpawnBehavior.Default,
            xOffset: actor.state.facing === Facing.Left ? WORDS_OFFSET : 0,
            yOffset: -1,
            inheritFacing: false,
          });

          if (called) {
            actor.sound(kittyCall, 'the cat lady calls her cat');
          }
        },

        /** The cat she is after, while it is loose on the street. */
        looseCat(): Way | undefined {
          const { cat: runaway, caught } = chase;

          if (
            runaway === undefined ||
            caught ||
            actor.game.play.unitOf(runaway)?.removed !== false
          ) {
            return undefined;
          }

          return actor.wayTo(runaway.seen.projectedX);
        },

        /** Measured from the split behind the screen, so that the way in from the left counts as ahead. */
        wayTo(x: number): Way {
          const ahead =
            worldCoordinate(x - OFFSCREEN_SPLIT_X) -
            worldCoordinate(actor.state.seen.projectedX - OFFSCREEN_SPLIT_X);

          return { distance: Math.abs(ahead), side: ahead < 0 ? 'left' : 'right' };
        },

        turnTowards(side: Side): void {
          actor.face('left');

          if (side === 'right') {
            actor.face('reverse');
          }
        },

        *chaseCat(): UnitSequence {
          for (;;) {
            const loose = actor.looseCat();

            if (loose !== undefined) {
              actor.callCat();
            }

            if (loose === undefined) {
              // No cat to catch: with it caught or gone, she goes home, but not before she has come on.
              if (actor.isInView()) {
                actor.state.timeout.passed = true;
              } else {
                actor.turnTowards(actor.wayTo(WorldView.left + WorldView.width / 2).side);
              }

              yield* actor.stride();
            } else {
              actor.turnTowards(loose.side);

              if (
                loose.distance < CATCH_FROM &&
                chase.leapt &&
                !hasCatOnFace(actor.game.play.player)
              ) {
                // It ran into her: she has it, and it is going home.
                chase.caught = true;
                chase.carried = true;
                carrying = true;
                actor.state.timeout.passed = true;
                yield actor.presentFrame(step(poses.GrabReach, { milliseconds: 222, stop: true }));
              } else if (loose.distance < GRAB_FROM) {
                yield* actor.grabAndMiss();
              } else {
                yield* actor.stride();
              }
            }
          }
        },

        *stride(): UnitSequence {
          yield actor.presentFrame(
            step(poses.WalkLongStride, { milliseconds: 167, unitsPerSecond: CHASE_SPEED }),
          );
          yield actor.presentFrame(step(poses.WalkFeetTogether, { milliseconds: 167 }));
        },

        /** The cat is never where her hands close. */
        *grabAndMiss(): UnitSequence {
          yield actor.presentFrame(step(poses.GrabReach, { milliseconds: 222, stop: true }));
          yield actor.presentFrame(step(poses.GrabMiss, { milliseconds: 333 }));
        },
      });

      return actor;
    }),
});
