import { banana } from '../projectiles/banana.js';
import { hit } from '../hit.js';
import { startSwing } from './swing.js';
import { UnitKind } from '../kinds.js';
import { UnitSize } from '../unit-size.js';
import { ENTER_FROM_RIGHT_X } from '../../geometry.js';
import { Interruption } from '../state.js';
import { landing } from '../../sounds/index.js';
import { SoundPriority } from '../sound-priority.js';
import { Impact } from '../impact.js';
import { SpawnBehavior, type Starts } from '../action.js';
import { fighter } from './fighter.js';
import { enemy } from '../declaration.js';
import { enterFacingLeftAt } from '../entry.js';
import { Band, body, Span } from '../shared/bodies.js';
import { step } from '../shared/frames.js';
import type { UnitSequence } from '../unit-script.js';

/** He swings his arms at a player within this many world units. */
const ARMS_RANGE = 66;

/** He leaps at a player within this many world units. */
const LEAP_RANGE = 90;

/** How often, in percent, he jumps again on the spot instead of advancing on the player. */
const JUMP_AGAIN_PERCENT = 50;

const ARM_SWINGS = 3;

const RETREAT_WALKS = 3;

/** The height a jump gains in each frame: fast at first, then slower to the top. */
// eslint-disable-next-line @typescript-eslint/no-magic-numbers -- heights, one per frame
const JUMP_RISE = [19, 10, 6, 3, 2, 0] as const;

/** Another gorilla starting a committed swing can keep the first one's blows going. */
export function gorillaState(): { armsKeepSwinging: boolean } {
  return { armsKeepSwinging: false };
}

/** He enters this far nearer the street than the usual entry from the right. */
const ENTRY_NEARER_UNITS = 20;

/** The gorilla comes in from the right edge. */
export const gorilla = enemy({
  name: UnitKind.Gorilla,
  // He is not lifted.
  attributes: { health: 5, timeoutMilliseconds: 80000, unanswered: [Impact.Lift] },
  poses: {
    KnuckleStand: {},
    WalkBent: {},
    WalkTall: {},
    LeapTucked: {
      anchor: 48,
      hurt: body(Span.broad, Band.standing),
      bottomInset: 42,
      picture: 'KnuckleStand',
    },
    LeapExtended: {},
    Grounded: {},
    ArmDrawn: {},
    SwingLevel: {},
    ArmExtended: { bearing: 2 },
    Landing: {
      anchor: 48,
      hurt: body(Span.broad, Band.standing),
      bottomInset: 42,
      picture: 'WalkTall',
    },
  },
  reactions: {
    stance: 'KnuckleStand',
    walkSecond: 'WalkBent',
    walkThird: 'WalkTall',
    recoil: 'LeapExtended',
    grounded: 'Grounded',
    reel: 'ArmDrawn',
    head: 'Landing',
  },
  pictureOptions: { common: { anchor: 48, hurt: body(Span.broad, Band.standing) } },
  enters: {
    right: { entry: enterFacingLeftAt(ENTER_FROM_RIGHT_X - ENTRY_NEARER_UNITS) },
  },
  companions: [banana],
  hits: { arms: hit(Impact.Combination, { height: 30, near: 0, far: 34, damage: 3 }) },
  /** Walks at the player and swings his arms, or jumps on the spot, throws a banana and leaps at him. */
  unit: ({ poses, hits }) => {
    /** A pause before each strike and a hold after it. */
    const swing = [null, hits.arms, null, null, hits.arms, null];

    return fighter((base) => {
      const shared = base.game.shared(gorillaState);
      const starts: Starts = {
        [SpawnBehavior.Default]: () => actor.approach(),
        [SpawnBehavior.Patrol]: () => actor.boundaryApproach(),
      };
      const actor = Object.assign(base, {
        starts,

        *approach(): UnitSequence {
          for (;;) {
            actor.letArmsEnd();
            actor.setInterruption(Interruption.ByHitsOnly);
            actor.face('partner');
            yield* actor.walk();
            actor.react('interruptible', {
              when: () => actor.isPlayerWithinProjectileRange(),
              play: () => actor.nearAttack(),
            });
          }
        },

        *walk(): UnitSequence {
          yield actor.presentFrame(
            step(poses.WalkBent, { milliseconds: 167, shift: 2, unitsPerSecond: 54 }),
          );
          yield actor.presentFrame(step(poses.KnuckleStand, { milliseconds: 167, ground: true }));
          yield actor.presentFrame(step(poses.WalkTall, { milliseconds: 167 }));
        },

        *nearAttack(): UnitSequence {
          yield actor.presentFrame(step(poses.KnuckleStand, { milliseconds: 111 }));
          yield* actor.swingArms();
          actor.face('reverse');

          do {
            yield* actor.walk();
          } while (actor.carriedCountLeft(RETREAT_WALKS));

          yield actor.refresh();
        },

        *boundaryApproach(): UnitSequence {
          actor.letArmsEnd();
          actor.face('partner');
          actor.setInterruption(Interruption.ByHitsOnly);

          if (actor.isBeyondEntryLimit()) {
            yield* actor.walk();
            yield actor.refresh();

            return;
          }

          for (;;) {
            yield* actor.jumpAttack();

            if (actor.chance(JUMP_AGAIN_PERCENT)) {
              continue;
            }

            actor.react('interruptible', {
              when: () => actor.isBeyondEntryLimit(),
              play: () => actor.boundaryTurn(),
            });

            while (!actor.isPlayerWithinLeapRange()) {
              yield* actor.walk();
            }

            yield* actor.leap();

            yield* actor.stalk();
          }
        },

        /** Once he has leapt at the player he stalks them until a reaction takes over. */
        *stalk(): UnitSequence {
          for (;;) {
            if (actor.isPlayerWithinMarginalReach()) {
              yield actor.presentFrame(step(poses.KnuckleStand));
              yield* actor.swingArms();
              actor.face('reverse');
            }

            yield* actor.walk();
          }
        },

        *boundaryTurn(): UnitSequence {
          actor.face('partner');
          yield actor.presentFrame(step(poses.KnuckleStand, { ground: true, stop: true }));
          yield actor.refresh();
        },

        /** The knuckle stand winds up each pair of blows, one level and one raised. */
        *swingArms(): UnitSequence {
          actor.setInterruption(Interruption.ByHitsOnly);
          actor.face('partner');
          actor.keepArmsSwinging();
          yield actor.presentFrame(step(poses.KnuckleStand, { stop: true }));

          while (startSwing(actor, swing, { continues: () => shared.armsKeepSwinging })) {
            yield actor.presentFrame(step(poses.KnuckleStand));
            yield actor.presentFrame(step(poses.SwingLevel, { milliseconds: 167 }));
            yield actor.presentFrame(step(poses.ArmExtended, { milliseconds: 167 }));

            if (!actor.carriedCountLeft(ARM_SWINGS)) {
              break;
            }
          }

          actor.letArmsEnd();
          yield actor.presentFrame(step(poses.KnuckleStand));
        },

        /** Jumps on the spot and throws a banana from the top of the jump. */
        *jumpAttack(): UnitSequence {
          yield actor.presentFrame(step(poses.KnuckleStand, { stop: true }));

          if (actor.changeSize({ size: UnitSize.Tall })) {
            actor.setInterruption(Interruption.ByNothing);
            yield* actor.rise();
            actor.launch({
              kind: UnitKind.Banana,
              behavior: SpawnBehavior.Default,
              xOffset: 24,
              yOffset: 49,
              inheritFacing: true,
            });
            yield* actor.comeDown();
          }

          actor.setInterruption(Interruption.ByAnything);
          yield actor.presentFrame(step(poses.KnuckleStand));
        },

        *leap(): UnitSequence {
          yield actor.presentFrame(step(poses.KnuckleStand, { unitsPerSecond: 135 }));
          actor.setInterruption(Interruption.ByNothing);

          if (actor.changeSize({ size: UnitSize.Tall })) {
            yield* actor.rise();
            yield* actor.comeDown();
          }

          actor.setInterruption(Interruption.ByAnything);
        },

        *rise(): UnitSequence {
          yield actor.presentFrame(step(poses.LeapExtended, { ground: true }));
          yield actor.presentFrame(step(poses.LeapTucked));
          yield* actor.presentFrames(JUMP_RISE.map((shift) => step(poses.LeapTucked, { shift })));
        },

        /** The street shakes where he lands. */
        *comeDown(): UnitSequence {
          yield actor.presentFrame(step(poses.Landing));
          yield actor.presentFrame(step(poses.Landing, { shift: -2 }));
          yield actor.presentFrame(step(poses.Landing, { shift: -3 }));
          yield actor.presentFrame(step(poses.Landing, { shift: -6 }));
          yield actor.presentFrame(step(poses.Landing, { shift: -10 }));
          yield actor.presentFrame(step(poses.Landing, { ground: true }));
          yield actor.presentFrame(step(poses.WalkTall));
          actor.sound(landing, SoundPriority.footfall, 'the gorilla lands');
          yield actor.presentFrame(step(poses.WalkTall));
          actor.requestBlowResponse();
          actor.changeSize('previous');
        },

        isPlayerWithinProjectileRange(): boolean {
          return actor.horizontalPlayerDistance() < ARMS_RANGE;
        },

        isPlayerWithinLeapRange(): boolean {
          return actor.horizontalPlayerDistance() < LEAP_RANGE;
        },

        requestBlowResponse(): void {
          actor.game.camera.requestShake();
        },

        keepArmsSwinging(): void {
          shared.armsKeepSwinging = true;
        },

        letArmsEnd(): void {
          shared.armsKeepSwinging = false;
        },
      });

      return actor;
    });
  },
});
