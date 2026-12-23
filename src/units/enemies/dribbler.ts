import { simulationSteps } from '../../timing.js';
import { basketball } from '../projectiles/basketball.js';
import { UnitSize } from '../unit-size.js';
import { Interruption } from '../state.js';
import { type ActionSelection, responses, SpawnBehavior, type Starts } from '../action.js';
import { UnitSignal } from '../signal.js';
import { Impact } from '../impact.js';
import { walkOffLeft } from './walks.js';
import { fighter } from './fighter.js';
import { enemy } from '../declaration.js';
import { step } from '../shared/frames.js';
import type { UnitSequence } from '../unit-script.js';
import { ballBounce, ballThrow } from '../../sounds/index.js';
import type { Unit } from '../unit.js';
import grin from '../../../assets/graphics/hud/dribbler-grin.png';
import gag from '../../../assets/graphics/hud/dribbler-idle.png';
import ouch from '../../../assets/graphics/hud/dribbler-ouch.png';

/** How often, in percent, he throws at once; otherwise he dribbles two more strides before the throw. */
const THROW_AT_ONCE_PERCENT = 90;

/** How high above his feet the ball leaves his hand in a throw, and how high when he aims at a face. */
const HAND_HEIGHT = 41;
const FACE_HEIGHT = 65;

/** Milliseconds he holds the ball up before it goes in the face of one who tried for his head. */
const SCORN_MS = 167;

/** How fast he comes on, and how fast he leaves when his time is up, in world units per second. */
const STROLL = 54;
const HURRY = 108;

/** Milliseconds he stands with the arm out after the throw. */
const THROW_MS = 389;

/** The dribbler comes in from the right edge, dribbling. */
export const dribbler = enemy({
  name: 'dribbler',
  portrait: { rest: grin, idle: gag, dazed: ouch },
  lines: {
    jumpedOver: ['huh'],
    defeated: ['bruh', 'zoinks'],
    hurt: ['yikes', 'bruh'],
    gloat: ['ha'],
    arrive: ['oi', 'meh'],
    banter: ['meh', 'oi'],
  },
  // A linked strike does not hold him, and his head is where the player's hands do not reach.
  attributes: {
    size: UnitSize.Tall,
    health: 6,
    unanswered: [Impact.Linked],
    headOutOfReach: true,
  },
  poses: {
    DribbleBallByKnee: {
      frames: [{ picture: 'dribble-ball-rising', offsetX: 1 }],
      hurt: { near: 12, far: 22, floor: 20, ceiling: 124 },
      bearing: 5,
    },
    DribbleBallAtWaist: {
      bearing: 3,
      frames: [{ picture: 'dribble-ball-falling', offsetX: 2 }],
      hurt: { near: 8, far: 20, floor: 20, ceiling: 124 },
    },
    DribbleBallByShin: {
      bearing: -3,
      frames: [{ picture: 'dribble-ball-near-ground', offsetX: 2 }],
      hurt: { near: 8, far: 24, floor: 20, ceiling: 124 },
    },
    DribbleBallOnGround: {
      frames: [{ picture: 'dribble-ball-rebound', offsetX: 2 }],
      hurt: { near: 10, far: 22, floor: 20, ceiling: 124 },
    },
    RecoilLeaningBack: {
      frames: ['recoil-off-balance'],
      anchor: 48,
      hurt: { near: 12, far: 30, floor: 20, ceiling: 124 },
    },
    KnockdownOnBack: {
      frames: ['knockdown-legs-raised'],
      hurt: { near: 6, far: 46, floor: 6, ceiling: 22 },
    },
    // Still hit as low as he lay: only the drawing has started to rise.
    GettingUp: { hurt: { near: 6, far: 42, floor: 6, ceiling: 22 }, bearing: 3 },
    KnockbackLeaningBack: {
      frames: ['recoil-off-balance'],
      anchor: 40,
      hurt: { near: 12, far: 30, floor: 20, ceiling: 124 },
      picture: 'RecoilLeaningBack',
    },
    ThrowBallWindup: {
      frames: ['throw-ball-overhead'],
      hurt: { near: 18, far: 38, floor: 20, ceiling: 124 },
    },
    SlamHeadOnly: {
      frames: ['slam-head-lowered'],
      hurt: { near: 8, far: 20, floor: 20, ceiling: 60 },
      bearing: 4,
    },
    ThrowBallFollowThrough: {
      frames: ['throw-ball-arm-low'],
      hurt: { near: 6, far: 22, floor: 20, ceiling: 110 },
    },
  },
  reactions: {
    stance: 'DribbleBallByKnee',
    walkSecond: 'DribbleBallAtWaist',
    walkThird: 'DribbleBallByShin',
    walkFourth: 'DribbleBallOnGround',
    recoil: 'RecoilLeaningBack',
    grounded: 'KnockdownOnBack',
    gettingUp: 'GettingUp',
    reel: 'KnockbackLeaningBack',
    head: 'SlamHeadOnly',
  },
  pictureOptions: { common: { anchor: 40 } },
  enters: { right: {} },
  companions: [basketball],
  /** Dribbles up to the player, throws the ball and turns away. */
  unit: ({ poses }) =>
    fighter((base) => {
      const starts: Starts = {
        [SpawnBehavior.Default]: () => actor.patrol(),
      };
      /** He is already answering a try for his head. */
      let scorning = false;
      const actor = Object.assign(base, {
        starts,

        answerToSignal: responses(base.answerToSignal, {
          [UnitSignal.ThrowRelease]: (): ActionSelection =>
            actor.select(() => actor.retreat(), 'signal:ThrowRelease'),
          [UnitSignal.HeadMissed]: (): ActionSelection =>
            actor.select(() => actor.ballInFace(), 'signal:HeadMissed'),
        }),

        /** Somebody tried for his head and came up short. He has the answer in his hands. */
        whenHeadMissed(attacker: Unit): void {
          if (scorning) {
            return;
          }

          actor.takePartner(attacker.state);
          actor.requestSignal(UnitSignal.HeadMissed);
        },

        /** He looks down at whoever tried it and puts the ball in his face. */
        *ballInFace(): UnitSequence {
          scorning = true;
          actor.setInterruption(Interruption.ByHitsOnly);
          actor.face('partner');
          yield actor.presentFrame(
            step(poses.ThrowBallWindup, { milliseconds: SCORN_MS, stop: true }),
          );

          if (actor.launchBall(SpawnBehavior.PointBlank, FACE_HEIGHT)) {
            const throwFrames = actor.countedPasses(simulationSteps(THROW_MS));

            do {
              yield actor.presentFrame(step(poses.ThrowBallFollowThrough));
            } while (throwFrames.another());
          }

          scorning = false;
          yield actor.refresh();
        },

        *whenTimedOut(): UnitSequence {
          yield* walkOffLeft(actor, () => actor.walk(HURRY));
        },

        *patrol(): UnitSequence {
          for (;;) {
            if (actor.isBeyondEntryLimit()) {
              do {
                actor.face('partner');
                yield* actor.walk();
              } while (actor.isBeyondEntryLimit());

              if (!actor.chance(THROW_AT_ONCE_PERCENT)) {
                actor.face('partner');
                yield* actor.walk();
                yield* actor.walk();
              }
            }

            if (actor.isBeyondEntryLimit()) {
              continue;
            }

            actor.face('partner');
            yield actor.presentFrame(
              step(poses.DribbleBallByKnee, { milliseconds: 111, stop: true }),
            );
            yield actor.presentFrame(step(poses.ThrowBallWindup, { milliseconds: 167 }));

            if (actor.launchBall()) {
              const throwFrames = actor.countedPasses(simulationSteps(THROW_MS));

              do {
                yield actor.presentFrame(step(poses.ThrowBallFollowThrough));
              } while (throwFrames.another());
            }

            actor.face('reverse');
            yield* actor.walk();
            yield actor.refresh();

            return;
          }
        },

        launchBall(
          behavior: SpawnBehavior = SpawnBehavior.Default,
          yOffset = HAND_HEIGHT,
        ): boolean {
          const thrown = actor.launch({
            kind: basketball.name,
            behavior,
            xOffset: 48,
            yOffset,
            inheritFacing: true,
          });

          if (thrown) {
            actor.sound(ballThrow, 'the dribbler throws his ball');
          }

          return thrown;
        },

        *walk(unitsPerSecond = STROLL): UnitSequence {
          yield actor.presentFrame(
            step(poses.DribbleBallByKnee, { milliseconds: 111, ground: true, unitsPerSecond }),
          );
          yield actor.presentFrame(step(poses.DribbleBallAtWaist, { milliseconds: 111 }));
          yield actor.presentFrame(step(poses.DribbleBallByShin, { milliseconds: 111 }));

          // Out of view he makes no sound.
          if (actor.isInView()) {
            actor.sound(ballBounce, 'the dribbler bounces his ball');
          }

          yield actor.presentFrame(step(poses.DribbleBallOnGround, { milliseconds: 111 }));
        },

        *retreat(): UnitSequence {
          actor.setInterruption(Interruption.ByHitsOnly);
          actor.face('partner');
          actor.face('reverse');
          yield* actor.walk();
          yield* actor.walk();
          yield actor.refresh();
        },
      });

      return actor;
    }),
});
