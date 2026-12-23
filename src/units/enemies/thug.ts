import { type BlowPrice, Contact } from './index.js';
import {
  offscreenSide,
  pendingStepDistance,
  REENTRY_FROM_LEFT_X,
  REENTRY_FROM_RIGHT_X,
  worldCoordinate,
} from '../../geometry.js';
import { Facing, headingOf } from '../facing.js';
import { Interruption } from '../state.js';
import { knifeThrust, slash as slashSound } from '../../sounds/index.js';
import { type ActionSelection, responses, SpawnBehavior, type Starts } from '../action.js';
import { UnitSignal } from '../signal.js';
import { Impact } from '../impact.js';
import { standardWalk } from './walks.js';
import { startSwing } from './swing.js';
import { fighter } from './fighter.js';
import { enemy } from '../declaration.js';
import { hit, type Hit } from '../hit.js';
import { Band } from '../shared/bodies.js';
import { step } from '../shared/frames.js';
import type { Pose } from '../shared/pose-sheet.js';
import type { BehaviorFactory, UnitSequence } from '../unit-script.js';
import grin from '../../../assets/graphics/hud/thug-grin.png';
import gag from '../../../assets/graphics/hud/thug-idle.png';
import ouch from '../../../assets/graphics/hud/thug-ouch.png';

// His choices, in percent.
/** He lets the player pass without attacking. */
const DECLINE_PERCENT = 45;

/** At the end of a lap he keeps his heading; otherwise he turns around. */
const KEEP_HEADING_PERCENT = 75;

/** A lap ends in an attack instead of patrolling on. */
const ATTACK_PERCENT = 55;

/** He leaves out the thrust after the swing of that attack. */
const SKIP_SECOND_STRIKE_PERCENT = 20;

/** He leaves out the slashes that end a slow attack. */
const SKIP_SLASHES_PERCENT = 75;

/** A jump does not make him flinch. */
const SKIP_FLINCH_PERCENT = 25;

/** Laps he patrols, in all, before he leaves. */
const PATROL_LAPS = 9;

/** What a blow that staggers him costs and scores. */
const STAGGER: BlowPrice = { stamina: 2, score: 150 };

/** One breath while he waits, in and out. */
const BREATH_MS = 960;

const SLASHES = 4;

const SLOW_SLASHES = 5;

const RETREAT_WALKS = 3;

/** The crossing slash moves the knife back past the fighter before the final hit. */
const CROSSING_SHIFT = -80;

/** The blade's contact origin is one row below the fighter's feet. */
const knife = { height: -1 };

/** Crossing the offscreen split moves the strike to the reentry point. The hit still
 * uses the facing of the turn, before the edge correction of the former prop. */
function returnStrokeX(x: number, facing: Facing): number {
  const next = worldCoordinate(x + pendingStepDistance(CROSSING_SHIFT * headingOf(facing)));
  const from = offscreenSide(x);
  const to = offscreenSide(next);

  if (!from || !to || from === to) {
    return next;
  }

  return to === 'right' ? REENTRY_FROM_RIGHT_X : REENTRY_FROM_LEFT_X;
}

/** The thug carries his knife in the same picture as his body. */
export const thug = enemy({
  name: 'thug',
  portrait: { rest: grin, idle: gag, dazed: ouch },
  lines: {
    jumpedOver: ['wha', 'huh'],
    defeated: ['bruh'],
    hurt: ['yikes', 'ow'],
    gloat: ['ha', 'meh'],
    arrive: ['oi'],
    banter: ['oi', 'meh', 'hmph', 'ha'],
  },
  poses: {
    WalkLongStride: {
      frames: ['walk-heel-lift'],
      hurt: { near: 12, far: 26, ...Band.standing },
    },
    WalkFeetTogether: { frames: [{ picture: 'walk-foot-passing', offsetX: -1 }], bearing: 7 },
    WalkFrontFootRaised: { frames: [{ picture: 'walk-heel-down', offsetX: -2 }], bearing: 4 },
    KnifeThrustBentArm: {
      frames: [{ picture: 'knife-thrust-draw-back', offsetX: -3 }],
      hurt: { near: 8, far: 22, floor: 24, ceiling: 72 },
    },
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
    // On both feet: where he stops to pick his cut. Struck as in his stride.
    StandKnifeLow: { hurt: { near: 12, far: 26, ...Band.standing } },
    // The wait with the knife over his head. Struck as in the wind-up of his swing.
    StandBladeUp: { frames: ['stand-blade-up-breath'], durationMs: BREATH_MS, loop: true },
    KnifeHeldUpright: {
      frames: ['knife-guard-shift'],
      hurt: { near: 10, far: 24, floor: 24, ceiling: 74 },
    },
    SlamHeadOnly: {
      frames: ['slam-head-lowered'],
      hurt: { near: 6, far: 20, floor: 4, ceiling: 32 },
    },
    FlinchKnifeAtHip: { frames: [{ picture: 'flinch-head-back', offsetX: -3 }] },
    KnifeThrustStraightArm: { frames: ['knife-thrust-retract'] },
    KnifeSwingWindup: { frames: ['knife-swing-overhead'] },
    KnifeSwingFollowThrough: { frames: ['knife-swing-retract'], bearing: 4 },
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
  // Two entries that differ in side, health (3 and 4) and timeout (40 and 30).
  enters: {
    right: { health: 3, timeoutMilliseconds: 35556 },
    left: { health: 4, timeoutMilliseconds: 26667 },
  },
  /** Cuts reach from the blade. The high swing reaches from the fighter. */
  hits: {
    upperCut: hit(Impact.Combination, { height: 40, near: -20, far: 30, damage: 1 }),
    lowerCut: hit(Impact.Combination, { height: 32, near: -20, far: 30, damage: 2 }),
    outerStrike: hit(Impact.Combination, { height: 86, near: 30, far: 60, damage: 1 }),
  },
  unit: ({ poses, hits }) => {
    // The first cut waits for the arm to straighten. He turns between the two low ones.
    const crossing = [null, hits.upperCut, hits.lowerCut, hits.lowerCut, hits.upperCut];

    return fighter((base) => {
      const starts: Starts = {
        [SpawnBehavior.Default]: () => actor.approach(),
        [SpawnBehavior.Patrol]: () => actor.patrol(),
        [SpawnBehavior.FastApproach]: {
          play: () => actor.fastApproach(),
          policy: { allowsLinkedFollowup: false },
        },
        [SpawnBehavior.MarginApproach]: {
          play: () => actor.enterBladeUp(),
          policy: { facingOnRefresh: Facing.Left },
        },
        [SpawnBehavior.SlowApproach]: {
          play: () => actor.slowApproach(),
          policy: { facingOnRefresh: Facing.Left },
        },
        [SpawnBehavior.RepeatedApproach]: {
          play: () => actor.repeatedApproach(),
          policy: { facingOnRefresh: Facing.Right },
        },
      };
      const actor = Object.assign(base, {
        starts,

        answerToImpact: responses(base.answerToImpact, {
          [Impact.Stagger]: (): ActionSelection =>
            actor.reaction(() => actor.staggerReaction(), 'impact:Stagger'),
        }),

        answerToSignal: responses(base.answerToSignal, {
          [UnitSignal.Jump]: (): ActionSelection =>
            actor.select(() => actor.briefInterruption(), 'signal:Jump', {
              facingOnRefresh: Facing.Right,
            }),
        }),

        *staggerReaction(): UnitSequence {
          actor.react('always', {
            when: () => !actor.partnerCommandMatches(),
            play: () => actor.refreshInput(),
          });
          actor.face('attacker');
          actor.payBlow(STAGGER);
          actor.alignPartnerAnchor(Contact.upright);
          yield actor.presentFrame(step(poses.FlinchKnifeAtHip, { ground: true }));
          yield* actor.playSteps([
            { frame: step(poses.WalkLongStride, { milliseconds: 111 }), shiftBefore: 14 },
            { frame: step(poses.FlinchKnifeAtHip, { milliseconds: 167 }), shiftBefore: -14 },
            { frame: step(poses.WalkLongStride, { milliseconds: 167 }), shiftBefore: 14 },
            { frame: step(poses.WalkLongStride, { milliseconds: 167 }), shiftBefore: 5 },
          ]);
          yield actor.refresh();
        },

        *refreshInput(): UnitSequence {
          yield actor.refresh();
        },

        *approach(): UnitSequence {
          actor.face('partner');
          actor.face('reverse');
          yield* standardWalk(actor);
          yield* standardWalk(actor);
          actor.react('interruptible', {
            when: () => actor.isPlayerWithinStageReach(),
            play: () => actor.nearAttack(),
          });

          for (;;) {
            actor.face('partner');
            yield* standardWalk(actor);
          }
        },

        *nearAttack(): UnitSequence {
          yield actor.presentFrame(step(poses.StandKnifeLow, { milliseconds: 111, stop: true }));

          if (!actor.chance(DECLINE_PERCENT)) {
            yield actor.presentFrame(step(poses.StandKnifeLow, { milliseconds: 222 }));
            yield* actor.upperThrust();
            yield actor.presentFrame(step(poses.StandKnifeLow, { milliseconds: 111 }));
          }

          yield actor.refresh();
        },

        *patrol(): UnitSequence {
          actor.face('partner');

          for (;;) {
            yield* standardWalk(actor);
            yield* standardWalk(actor);

            // Out of sight he neither turns away nor cuts: he comes in to the player first.
            if (actor.isBeyondEntryLimit()) {
              actor.face('partner');
              continue;
            }

            if (!actor.chance(KEEP_HEADING_PERCENT)) {
              actor.face('reverse');
            }

            if (actor.chance(ATTACK_PERCENT)) {
              yield actor.presentFrame(
                step(poses.StandKnifeLow, { milliseconds: 167, stop: true }),
              );
              yield* actor.overheadSwing();
              yield actor.presentFrame(step(poses.StandKnifeLow, { milliseconds: 111 }));

              if (!actor.chance(SKIP_SECOND_STRIKE_PERCENT)) {
                yield* actor.upperThrust();
              }
            } else if (!actor.carriedCountLeft(PATROL_LAPS)) {
              yield actor.refresh();

              return;
            }
          }
        },

        *enterBladeUp(): UnitSequence {
          actor.react('interruptible', {
            when: () => actor.isPlayerWithinMarginalReach(),
            play: () => actor.marginAttack(),
          });

          const beyondEntryLimit = actor.isBeyondEntryLimit();

          actor.face('partner');

          if (beyondEntryLimit) {
            yield* actor.fastWalk();
          } else {
            yield actor.presentFrame(step(poses.StandBladeUp, { milliseconds: 222, stop: true }));
          }

          yield actor.refresh();
        },

        *marginAttack(): UnitSequence {
          actor.face('partner');
          yield actor.presentFrame(step(poses.KnifeHeldUpright, { stop: true }));
          yield actor.presentFrame(step(poses.StandKnifeLow, { stop: true }));
          yield* actor.upperThrust();
          yield actor.presentFrame(step(poses.StandKnifeLow));
          yield* actor.overheadSwing();
          yield actor.presentFrame(step(poses.StandKnifeLow));
          actor.face('partner');
          yield* actor.lowerThrust();

          do {
            yield* actor.crossSlash();
          } while (actor.carriedCountLeft(SLASHES));

          yield actor.refresh();
        },

        *fastApproach(): UnitSequence {
          yield* actor.chase(() => actor.fastAttack());
        },

        /** Walks fast towards the player, facing it before every stride, and strikes with `attack` once in reach. */
        *chase(attack: BehaviorFactory): UnitSequence {
          actor.react('interruptible', {
            when: () => actor.isPlayerWithinStageReach(),
            play: attack,
          });

          for (;;) {
            actor.face('partner');
            yield* actor.fastWalk();
          }
        },

        *fastAttack(): UnitSequence {
          yield actor.presentFrame(step(poses.StandKnifeLow, { milliseconds: 167, stop: true }));
          yield* actor.upperThrust();
          yield* actor.overheadSwing();
          actor.face('reverse');
          yield actor.presentFrame(step(poses.StandKnifeLow, { milliseconds: 222, stop: true }));
          yield* actor.lowerThrust();
          yield* actor.upperThrust();
          yield actor.presentFrame(step(poses.StandKnifeLow, { milliseconds: 167 }));
          actor.face('partner');
          actor.face('reverse');

          do {
            yield* actor.fastWalk();
          } while (actor.carriedCountLeft(RETREAT_WALKS));

          yield actor.refresh();
        },

        *slowApproach(): UnitSequence {
          actor.react('interruptible', {
            when: () => actor.isPlayerWithinStageReach(),
            play: () => actor.slowAttack(),
          });

          for (;;) {
            yield* actor.fastWalk();
            actor.face('partner');
          }
        },

        *slowAttack(): UnitSequence {
          yield actor.presentFrame(step(poses.StandKnifeLow, { stop: true }));
          yield* actor.upperThrust();
          yield actor.presentFrame(step(poses.StandKnifeLow));
          yield* actor.overheadSwing();
          yield actor.presentFrame(step(poses.StandKnifeLow, { milliseconds: 111 }));
          yield* actor.upperThrust();

          if (!actor.chance(SKIP_SLASHES_PERCENT)) {
            do {
              yield* actor.crossSlash();
            } while (actor.carriedCountLeft(SLOW_SLASHES));
          }

          actor.face('partner');
          actor.face('reverse');

          do {
            yield* actor.fastWalk();
          } while (actor.carriedCountLeft(RETREAT_WALKS));

          yield actor.refresh();
        },

        *repeatedApproach(): UnitSequence {
          yield* actor.chase(() => actor.repeatedAttack());
        },

        *repeatedAttack(): UnitSequence {
          yield actor.presentFrame(step(poses.StandKnifeLow, { stop: true }));
          yield* actor.upperThrust();
          yield actor.presentFrame(step(poses.StandKnifeLow));
          yield* actor.overheadSwing();
          yield actor.presentFrame(step(poses.StandKnifeLow));
          actor.face('partner');
          yield* actor.lowerThrust();

          do {
            yield* actor.crossSlash();
          } while (actor.carriedCountLeft(SLASHES));

          yield actor.refresh();
        },

        /** A jump startles him; then he goes on with what he was doing. */
        *briefInterruption(): UnitSequence {
          actor.setInterruption(Interruption.ByNothing);

          if (!actor.chance(SKIP_FLINCH_PERCENT)) {
            actor.face('partner');
            yield actor.presentFrame(step(poses.FlinchKnifeAtHip, { milliseconds: 222 }));
            yield actor.presentFrame(step(poses.FlinchKnifeAtHip, { milliseconds: 222 }));
          }

          yield actor.presentFrame(step(poses.WalkLongStride));
          actor.setInterruption(Interruption.ByAnything);
          yield actor.resume();
        },

        /** Start high and finish with two cuts, each as the blade comes down to where it is drawn. */
        *overheadSwing(): UnitSequence {
          actor.sound(slashSound, 'overhead slash');
          actor.setInterruption(Interruption.ByHitsOnly);
          yield actor.presentFrame(step(poses.KnifeSwingWindup, { milliseconds: 111, stop: true }));
          actor.strike(hits.outerStrike);
          yield actor.presentFrame(step(poses.KnifeHeldUpright));

          if (startSwing(actor, [null, hits.upperCut, null, hits.lowerCut], knife)) {
            yield actor.presentFrame(step(poses.KnifeHeldUpright));
            yield actor.presentFrame(step(poses.KnifeThrustStraightArm, { milliseconds: 111 }));
            yield actor.presentFrame(step(poses.KnifeSwingFollowThrough, { milliseconds: 111 }));
          }

          actor.setInterruption(Interruption.ByAnything);
        },

        *upperThrust(): UnitSequence {
          yield* actor.thrust(hits.upperCut, poses.KnifeThrustStraightArm);
        },

        *lowerThrust(): UnitSequence {
          yield* actor.thrust(hits.lowerCut, poses.KnifeSwingFollowThrough);
        },

        *thrust(cut: Hit, closing: Pose): UnitSequence {
          actor.sound(knifeThrust, 'the thug thrusts');
          actor.setInterruption(Interruption.ByHitsOnly);
          yield actor.presentFrame(step(poses.KnifeThrustBentArm, { stop: true }));

          if (startSwing(actor, [null, cut], knife)) {
            yield actor.presentFrame(step(poses.KnifeThrustBentArm));
            yield actor.presentFrame(step(closing, { milliseconds: 111 }));
          }

          actor.setInterruption(Interruption.ByAnything);
        },

        /** Slashes out, turns around and slashes back. */
        *crossSlash(): UnitSequence {
          const slash = hits.outerStrike;

          actor.sound(slashSound, 'cross slash');
          actor.setInterruption(Interruption.ByHitsOnly);
          actor.face('partner');
          yield actor.presentFrame(step(poses.KnifeSwingWindup, { stop: true }));

          if (
            startSwing(actor, crossing, {
              ...knife,
              crossing: { before: 3, returnX: returnStrokeX },
            })
          ) {
            actor.strike(slash);
            yield actor.presentFrame(step(poses.KnifeHeldUpright));
            yield actor.presentFrame(step(poses.KnifeThrustStraightArm));
            yield actor.presentFrame(step(poses.KnifeSwingFollowThrough));
            actor.face('partner');
            actor.face('reverse');
            yield actor.presentFrame(step(poses.KnifeSwingFollowThrough));
            yield actor.presentFrame(step(poses.KnifeThrustStraightArm));
            actor.strike(slash);
            yield actor.presentFrame(step(poses.KnifeHeldUpright));
            yield actor.presentFrame(step(poses.KnifeSwingWindup));
          }

          actor.setInterruption(Interruption.ByAnything);
        },

        *fastWalk(): UnitSequence {
          yield actor.presentFrame(
            step(poses.WalkLongStride, { milliseconds: 111, ground: true, unitsPerSecond: 81 }),
          );
          yield actor.presentFrame(step(poses.WalkFeetTogether, { milliseconds: 111 }));
          yield actor.presentFrame(step(poses.WalkFrontFootRaised, { milliseconds: 111 }));
        },
      });

      return actor;
    });
  },
});
