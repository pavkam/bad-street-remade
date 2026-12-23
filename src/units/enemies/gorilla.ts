import { banana } from '../projectiles/banana.js';
import { hit } from '../hit.js';
import { startSwing } from './swing.js';
import { UnitSize } from '../unit-size.js';
import { ENTER_FROM_RIGHT_X } from '../../geometry.js';
import { Interruption } from '../state.js';
import { bananaThrow, gorillaSwing, landing } from '../../sounds/index.js';
import { Impact } from '../impact.js';
import { SpawnBehavior, type Starts } from '../action.js';
import { fighter } from './fighter.js';
import { enemy } from '../declaration.js';
import { enterFacingLeftAt } from '../entry.js';
import { Band, body, Span } from '../shared/bodies.js';
import { step } from '../shared/frames.js';
import type { UnitSequence } from '../unit-script.js';
import grin from '../../../assets/graphics/hud/gorilla-grin.png';
import gag from '../../../assets/graphics/hud/gorilla-idle.png';
import ouch from '../../../assets/graphics/hud/gorilla-ouch.png';

/** He swings his arms at a player within this many world units. */
const ARMS_RANGE = 66;

/** He leaps at a player within this many world units. */
const LEAP_RANGE = 90;

/** He throws from where he is at a player out of arm's reach but closer than this many world units. */
const THROW_RANGE = 170;

/** How often, in percent, he stops to throw after a walk that leaves the player in throwing range. */
const THROW_PERCENT = 25;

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

declare module '../action.js' {
  interface FamilyBehaviors {
    'throwing-approach': true;
  }
}

/**
 * A street states this for a gorilla that walks in as usual and also throws bananas on the way. A
 * patrolling gorilla throws without it; any other gorilla never throws.
 */
export const throwingBananas = { behavior: 'throwing-approach' } as const;

/** He enters this far nearer the street than the usual entry from the right. */
const ENTRY_NEARER_UNITS = 20;

/** The gorilla comes in from the right edge. */
export const gorilla = enemy({
  name: 'gorilla',
  portrait: { rest: grin, idle: gag, dazed: ouch },
  lines: {
    jumpedOver: ['ook'],
    defeated: ['ook', 'ugh'],
    hurt: ['ook'],
    gloat: ['ook', 'ha'],
    arrive: ['ook', 'grr'],
    banter: ['ook', 'grr', 'huh'],
  },
  // He is not lifted.
  // Dirt in the eyes is nothing to him: he does not so much as blink.
  attributes: { health: 5, timeoutMilliseconds: 80000, unanswered: [Impact.Lift, Impact.Dust] },
  poses: {
    WalkKnucklesDown: { bearing: 2, frames: [{ picture: 'walk-knuckles-bent', offsetX: -1 }] },
    WalkFrontArmDown: {
      bearing: -1,
      frames: [{ picture: 'walk-front-arm-lift', offsetX: -3, extraHeight: 2 }],
    },
    WalkRearArmDown: { frames: [{ picture: 'walk-rear-arm-bent', offsetX: -4, extraHeight: 1 }] },
    JumpKneesTucked: {
      frames: [{ picture: 'walk-knuckles-bent', offsetX: -1 }],
      anchor: 48,
      hurt: body(Span.broad, Band.standing),
      bottomInset: 42,
      picture: 'WalkKnucklesDown',
    },
    JumpArmsBack: { frames: ['jump-legs-tucked'] },
    KnockdownCurled: { frames: ['knockdown-settle'] },
    GettingUp: {},
    PunchWindup: { frames: [{ picture: 'punch-crouch', offsetX: -2 }] },
    PunchStraight: { frames: [{ picture: 'punch-retract', offsetX: -2 }] },
    PunchFollowThrough: { frames: ['punch-shoulder-turn'], bearing: 2 },
    JumpLanding: {
      frames: ['walk-rear-arm-bent'],
      anchor: 48,
      hurt: body(Span.broad, Band.standing),
      bottomInset: 42,
      picture: 'WalkRearArmDown',
    },
  },
  reactions: {
    stance: 'WalkKnucklesDown',
    walkSecond: 'WalkFrontArmDown',
    walkThird: 'WalkRearArmDown',
    recoil: 'JumpArmsBack',
    grounded: 'KnockdownCurled',
    gettingUp: 'GettingUp',
    reel: 'PunchWindup',
    head: 'JumpLanding',
  },
  pictureOptions: { common: { anchor: 48, hurt: body(Span.broad, Band.standing) } },
  enters: {
    right: { entry: enterFacingLeftAt(ENTER_FROM_RIGHT_X - ENTRY_NEARER_UNITS) },
  },
  companions: [banana],
  hits: { arms: hit(Impact.Combination, { height: 30, near: 0, far: 34, damage: 3 }) },
  /** Walks at the player, swinging his arms or leaping at him; some streets have him throw bananas. */
  unit: ({ poses, hits }) => {
    /** A pause before each strike and a hold after it. */
    const swing = [null, hits.arms, null, null, hits.arms, null];

    return fighter((base) => {
      const shared = base.game.shared(gorillaState);
      let thrown = false;
      const starts: Starts = {
        [SpawnBehavior.Default]: () => actor.approach(),
        [SpawnBehavior.Patrol]: () => actor.boundaryApproach(),
        [throwingBananas.behavior]: () => actor.approach({ throwsBananas: true }),
      };
      const actor = Object.assign(base, {
        starts,

        *approach({ throwsBananas = false } = {}): UnitSequence {
          for (;;) {
            actor.letArmsEnd();
            actor.setInterruption(Interruption.ByHitsOnly);
            actor.face('partner');
            yield* actor.walk();

            if (throwsBananas) {
              yield* actor.throwNowAndThen();
            }

            actor.react('interruptible', {
              when: () => actor.isPlayerWithinProjectileRange(),
              play: () => actor.nearAttack(),
            });
          }
        },

        *walk(): UnitSequence {
          yield actor.presentFrame(
            step(poses.WalkFrontArmDown, { milliseconds: 167, shift: 2, unitsPerSecond: 54 }),
          );
          yield actor.presentFrame(
            step(poses.WalkKnucklesDown, { milliseconds: 167, ground: true }),
          );
          yield actor.presentFrame(step(poses.WalkRearArmDown, { milliseconds: 167 }));
        },

        *nearAttack(): UnitSequence {
          yield actor.presentFrame(step(poses.WalkKnucklesDown, { milliseconds: 111 }));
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
            // The player may have gone past him while he was in the air.
            actor.face('partner');

            if (actor.chance(JUMP_AGAIN_PERCENT)) {
              continue;
            }

            actor.react('interruptible', {
              when: () => actor.isBeyondEntryLimit(),
              play: () => actor.boundaryTurn(),
            });

            while (!actor.isPlayerWithinLeapRange()) {
              yield* actor.walk();
              yield* actor.throwNowAndThen();
            }

            yield* actor.leap();

            yield* actor.stalk();
          }
        },

        /** Once he has leapt at the player he stalks them until a reaction takes over. */
        *stalk(): UnitSequence {
          for (;;) {
            if (actor.isPlayerWithinMarginalReach()) {
              yield actor.presentFrame(step(poses.WalkKnucklesDown));
              yield* actor.swingArms();
              actor.face('reverse');
            }

            yield* actor.walk();
            yield* actor.throwNowAndThen();
          }
        },

        *boundaryTurn(): UnitSequence {
          actor.face('partner');
          yield actor.presentFrame(step(poses.WalkKnucklesDown, { ground: true, stop: true }));
          yield actor.refresh();
        },

        /** The knuckle stand winds up each pair of blows, one level and one raised. */
        *swingArms(): UnitSequence {
          actor.setInterruption(Interruption.ByHitsOnly);
          actor.face('partner');
          actor.keepArmsSwinging();
          yield actor.presentFrame(step(poses.WalkKnucklesDown, { stop: true }));

          while (startSwing(actor, swing, { continues: () => shared.armsKeepSwinging })) {
            yield actor.presentFrame(step(poses.WalkKnucklesDown));
            actor.sound(gorillaSwing, 'the gorilla swings his arms');
            yield actor.presentFrame(step(poses.PunchStraight, { milliseconds: 167 }));
            actor.sound(gorillaSwing, 'the gorilla swings his arms');
            yield actor.presentFrame(step(poses.PunchFollowThrough, { milliseconds: 167 }));

            if (!actor.carriedCountLeft(ARM_SWINGS)) {
              break;
            }
          }

          actor.letArmsEnd();
          yield actor.presentFrame(step(poses.WalkKnucklesDown));
        },

        /**
         * Between walks he stops to throw at a player who is some way off: the first chance he gets,
         * so that nobody meets him without seeing it, and now and then after that.
         */
        *throwNowAndThen(): UnitSequence {
          if (actor.isPlayerWithinThrowRange() && (!thrown || actor.chance(THROW_PERCENT))) {
            actor.face('partner');
            yield* actor.jumpAttack();
          }
        },

        /** Jumps on the spot and throws a banana from the top of the jump. */
        *jumpAttack(): UnitSequence {
          yield actor.presentFrame(step(poses.WalkKnucklesDown, { stop: true }));

          if (actor.changeSize({ size: UnitSize.Tall })) {
            actor.setInterruption(Interruption.ByNothing);
            yield* actor.rise();

            if (
              actor.launch({
                kind: banana.name,
                behavior: SpawnBehavior.Default,
                xOffset: 24,
                yOffset: 49,
                inheritFacing: true,
              })
            ) {
              thrown = true;
              actor.sound(bananaThrow, 'the gorilla throws a banana');
            }

            yield* actor.comeDown();
          }

          actor.setInterruption(Interruption.ByAnything);
          yield actor.presentFrame(step(poses.WalkKnucklesDown));
        },

        *leap(): UnitSequence {
          yield actor.presentFrame(step(poses.WalkKnucklesDown, { unitsPerSecond: 135 }));
          actor.setInterruption(Interruption.ByNothing);

          if (actor.changeSize({ size: UnitSize.Tall })) {
            yield* actor.rise();
            yield* actor.comeDown();
          }

          actor.setInterruption(Interruption.ByAnything);
        },

        *rise(): UnitSequence {
          yield actor.presentFrame(step(poses.JumpArmsBack, { ground: true }));
          yield actor.presentFrame(step(poses.JumpKneesTucked));
          yield* actor.presentFrames(
            JUMP_RISE.map((shift) => step(poses.JumpKneesTucked, { shift })),
          );
        },

        /** The street shakes where he lands. */
        *comeDown(): UnitSequence {
          yield actor.presentFrame(step(poses.JumpLanding));
          yield actor.presentFrame(step(poses.JumpLanding, { shift: -2 }));
          yield actor.presentFrame(step(poses.JumpLanding, { shift: -3 }));
          yield actor.presentFrame(step(poses.JumpLanding, { shift: -6 }));
          yield actor.presentFrame(step(poses.JumpLanding, { shift: -10 }));
          yield actor.presentFrame(step(poses.JumpLanding, { ground: true }));
          yield actor.presentFrame(step(poses.WalkRearArmDown));
          actor.sound(landing, 'the gorilla lands');
          yield actor.presentFrame(step(poses.WalkRearArmDown));
          actor.requestBlowResponse();
          actor.changeSize('previous');
        },

        isPlayerWithinProjectileRange(): boolean {
          return actor.horizontalPlayerDistance() < ARMS_RANGE;
        },

        isPlayerWithinLeapRange(): boolean {
          return actor.horizontalPlayerDistance() < LEAP_RANGE;
        },

        /** Never from the entry margin, where neither he nor the throw would be seen. */
        isPlayerWithinThrowRange(): boolean {
          const distance = actor.horizontalPlayerDistance();

          return distance >= ARMS_RANGE && distance < THROW_RANGE && !actor.isBeyondEntryLimit();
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
