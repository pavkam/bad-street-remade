import type { BlowPrice } from './index.js';
import {
  gridPosition,
  offscreenSide,
  pendingStepDistance,
  REENTRY_FROM_LEFT_X,
  REENTRY_FROM_RIGHT_X,
  RULE_GRID_UNITS,
  UnitWidth,
  worldCoordinate,
  wrapPage,
} from '../../geometry.js';
import { UnitKind } from '../kinds.js';
import { Facing, headingOf, oppositeFacing } from '../facing.js';
import { Interruption } from '../state.js';
import { mafiosoMiddleStrike, mafiosoOuterStrike } from '../../sounds/index.js';
import { SoundPriority } from '../sound-priority.js';
import { type ActionSelection, sameIdentity, SpawnBehavior, type Starts } from '../action.js';
import { UnitSignal } from '../signal.js';
import { Impact } from '../impact.js';
import { standardWalk } from './walks.js';
import { sheet as playerSheet } from '../player/poses.js';
import { fighter } from './fighter.js';
import { enemy } from '../declaration.js';
import { hit, type Hit } from '../hit.js';
import { Band } from '../shared/bodies.js';
import { step } from '../shared/frames.js';
import { type Pose, poseSheet } from '../shared/pose-sheet.js';
import type { BehaviorFactory, UnitSequence } from '../unit-script.js';

const sheet = poseSheet(
  'mafioso',
  {
    WalkWide: { hurt: { near: 12, far: 26, ...Band.standing } },
    WalkUpright: { bearing: 2 },
    WalkStep: { bearing: 2 },
    KnifeForward: { hurt: { near: 8, far: 22, floor: 24, ceiling: 72 } },
    KneeRaised: { anchor: 48, hurt: { near: 20, far: 38, floor: 24, ceiling: 74 } },
    Grounded: { anchor: 48, hurt: { near: 8, far: 38, floor: 4, ceiling: 26 } },
    FallingSeated: { anchor: 36, hurt: { near: 10, far: 24, floor: 24, ceiling: 74 } },
    BladeRaised: { hurt: { near: 10, far: 24, floor: 24, ceiling: 74 } },
    Head: { hurt: { near: 6, far: 20, floor: 4, ceiling: 32 } },
    KnifeLow: {},
    KnifeRetracted: {},
    BladeOverhead: {},
    StrikeRecover: { bearing: 4 },
  },
  {
    stance: 'WalkWide',
    walkSecond: 'WalkUpright',
    walkThird: 'WalkStep',
    recoil: 'KneeRaised',
    grounded: 'Grounded',
    reel: 'FallingSeated',
    head: 'Head',
    flinch: 'KnifeLow',
  },
  { common: { anchor: 40, hurt: { near: 16, far: 26, ...Band.standing } } },
);

const { poses } = sheet;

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
const SLASHES = 4;
const SLOW_SLASHES = 5;
const RETREAT_WALKS = 3;

/** Cuts reach from the blade. The high swing reaches from the fighter. */
const hits = {
  upperCut: hit(Impact.Combination, { height: 40, near: -20, far: 30, damage: 1 }),
  lowerCut: hit(Impact.Combination, { height: 32, near: -20, far: 30, damage: 2 }),
  outerStrike: hit(Impact.Combination, { height: 86, near: 30, far: 60, damage: 1 }),
};
/** The crossing slash moves the knife back past the fighter before the final hit. */
const CROSSING_SHIFT = -80;
const crossing = [hits.upperCut, hits.lowerCut, hits.lowerCut, hits.upperCut];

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

const mafiosoUnit = fighter((base) => {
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
  const originalAnswerToSignal = base.answerToSignal;
  const originalAnswerToImpact = base.answerToImpact;
  const actor = Object.assign(base, {
    starts,

    answerToImpact(impact: Impact): ActionSelection | undefined {
      switch (impact) {
        case Impact.Stagger:
          return actor.reaction(() => actor.staggerReaction(), 'impact:Stagger');
        default:
          return originalAnswerToImpact(impact);
      }
    },

    answerToSignal(signal: UnitSignal): ActionSelection | undefined {
      switch (signal) {
        case UnitSignal.Jump:
          return actor.select(() => actor.briefInterruption(), 'signal:Jump', {
            facingOnRefresh: Facing.Right,
          });
        default:
          return originalAnswerToSignal(signal);
      }
    },

    *staggerReaction(): UnitSequence {
      actor.react('always', () => !actor.partnerCommandMatches(), {
        create: () => actor.refreshInput(),
      });
      actor.face('attacker');
      actor.payBlow(STAGGER);
      actor.alignPartnerAnchor(playerSheet.poses.StrikeExtended);
      yield actor.presentFrame(step(poses.KnifeLow, { ground: true }));
      yield* actor.playSteps([
        { frame: step(poses.WalkWide, { milliseconds: 111 }), shiftBefore: 14 },
        { frame: step(poses.KnifeLow, { milliseconds: 167 }), shiftBefore: -14 },
        { frame: step(poses.WalkWide, { milliseconds: 167 }), shiftBefore: 14 },
        { frame: step(poses.WalkWide, { milliseconds: 167 }), shiftBefore: 5 },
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
      actor.react('interruptible', () => actor.isPlayerWithinStageReach(), {
        create: () => actor.nearAttack(),
      });

      for (;;) {
        actor.face('partner');
        yield* standardWalk(actor);
      }
    },

    *nearAttack(): UnitSequence {
      yield actor.presentFrame(step(poses.WalkWide, { milliseconds: 111, stop: true }));

      if (!actor.chance(DECLINE_PERCENT)) {
        yield actor.presentFrame(step(poses.WalkWide, { milliseconds: 222 }));
        yield* actor.upperThrust();
        yield actor.presentFrame(step(poses.WalkWide, { milliseconds: 111 }));
      }

      yield actor.refresh();
    },

    *patrol(): UnitSequence {
      actor.face('partner');

      for (;;) {
        yield* standardWalk(actor);
        yield* standardWalk(actor);

        if (!actor.chance(KEEP_HEADING_PERCENT)) {
          actor.face('reverse');
        }

        if (actor.chance(ATTACK_PERCENT)) {
          yield actor.presentFrame(step(poses.WalkWide, { milliseconds: 167, stop: true }));
          yield* actor.overheadSwing();
          yield actor.presentFrame(step(poses.WalkWide, { milliseconds: 111 }));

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
      actor.react('interruptible', () => actor.isPlayerWithinMarginalReach(), {
        create: () => actor.marginAttack(),
      });

      const beyondEntryLimit = actor.isBeyondEntryLimit();

      actor.face('partner');

      if (beyondEntryLimit) {
        yield* actor.fastWalk();
      } else {
        yield actor.presentFrame(step(poses.BladeOverhead, { milliseconds: 222, stop: true }));
      }

      yield actor.refresh();
    },

    *marginAttack(): UnitSequence {
      actor.face('partner');
      yield actor.presentFrame(step(poses.BladeRaised, { stop: true }));
      yield actor.presentFrame(step(poses.WalkWide, { stop: true }));
      yield* actor.upperThrust();
      yield actor.presentFrame(step(poses.WalkWide));
      yield* actor.overheadSwing();
      yield actor.presentFrame(step(poses.WalkWide));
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
      actor.react('interruptible', () => actor.isPlayerWithinStageReach(), { create: attack });

      for (;;) {
        actor.face('partner');
        yield* actor.fastWalk();
      }
    },

    *fastAttack(): UnitSequence {
      yield actor.presentFrame(step(poses.WalkWide, { milliseconds: 167, stop: true }));
      yield* actor.upperThrust();
      yield* actor.overheadSwing();
      actor.face('reverse');
      yield actor.presentFrame(step(poses.WalkWide, { milliseconds: 222, stop: true }));
      yield* actor.lowerThrust();
      yield* actor.upperThrust();
      yield actor.presentFrame(step(poses.WalkWide, { milliseconds: 167 }));
      actor.face('partner');
      actor.face('reverse');

      do {
        yield* actor.fastWalk();
      } while (actor.carriedCountLeft(RETREAT_WALKS));

      yield actor.refresh();
    },

    *slowApproach(): UnitSequence {
      actor.react('interruptible', () => actor.isPlayerWithinStageReach(), {
        create: () => actor.slowAttack(),
      });

      for (;;) {
        yield* actor.fastWalk();
        actor.face('partner');
      }
    },

    *slowAttack(): UnitSequence {
      yield actor.presentFrame(step(poses.WalkWide, { stop: true }));
      yield* actor.upperThrust();
      yield actor.presentFrame(step(poses.WalkWide));
      yield* actor.overheadSwing();
      yield actor.presentFrame(step(poses.WalkWide, { milliseconds: 111 }));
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
      yield actor.presentFrame(step(poses.WalkWide, { stop: true }));
      yield* actor.upperThrust();
      yield actor.presentFrame(step(poses.WalkWide));
      yield* actor.overheadSwing();
      yield actor.presentFrame(step(poses.WalkWide));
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
        yield actor.presentFrame(step(poses.KnifeLow, { milliseconds: 222 }));
        yield actor.presentFrame(step(poses.KnifeLow, { milliseconds: 222 }));
      }

      yield actor.presentFrame(step(poses.WalkWide));
      actor.setInterruption(Interruption.ByAnything);
      yield actor.resume();
    },

    /**
     * The knife occupies the single prop space from wind-up through the final cut. A hold
     * keeps the picture without another hit. The crossing cut lands before the turn, so
     * the last stroke alone uses the other side of the fighter.
     */
    swing(cuts: readonly (Hit | null)[]): boolean {
      const { state, game, control } = actor;

      if (!game.play.canUseWeapon()) {
        return false;
      }

      const command = control.lastSelection?.identity;
      const { facing } = state;
      const offset = facing === Facing.Right ? UnitWidth.onePlace : -UnitWidth.prop;
      let index = 0;
      const blade = {
        x: worldCoordinate(state.x + offset),
        get projectedX(): number {
          return gridPosition(blade.x, RULE_GRID_UNITS);
        },
        anchor: UnitWidth.prop,
        groundRow: wrapPage(state.y + 1),
        facing,
        advance(): boolean {
          const cut = cuts[index++];

          if (cut === undefined || !sameIdentity(command, control.lastSelection?.identity)) {
            return false;
          }

          if (cut) {
            actor.strike(cut, blade);
          }

          if (cuts === crossing && index === crossing.length - 1) {
            blade.x = returnStrokeX(blade.x, facing);
            blade.facing = oppositeFacing(facing);
          }

          return true;
        },
      };

      actor.weapon = blade;

      return true;
    },

    /** Start high and finish with two cuts, each held for a second frame. */
    *overheadSwing(): UnitSequence {
      actor.sound(mafiosoOuterStrike, SoundPriority.mafiosoStrike, 'the mafioso swings');
      actor.setInterruption(Interruption.ByHitsOnly);
      yield actor.presentFrame(step(poses.BladeOverhead, { milliseconds: 111, stop: true }));
      actor.strike(hits.outerStrike);
      yield actor.presentFrame(step(poses.BladeRaised));

      if (actor.swing([hits.upperCut, null, hits.lowerCut, null])) {
        yield actor.presentFrame(step(poses.BladeRaised));
        yield actor.presentFrame(step(poses.KnifeRetracted, { milliseconds: 111 }));
        yield actor.presentFrame(step(poses.StrikeRecover, { milliseconds: 111 }));
      }

      actor.setInterruption(Interruption.ByAnything);
    },

    *upperThrust(): UnitSequence {
      yield* actor.thrust(hits.upperCut, poses.KnifeRetracted);
    },

    *lowerThrust(): UnitSequence {
      yield* actor.thrust(hits.lowerCut, poses.StrikeRecover);
    },

    *thrust(cut: Hit, closing: Pose): UnitSequence {
      actor.sound(mafiosoMiddleStrike, SoundPriority.mafiosoStrike, 'the mafioso thrusts');
      actor.setInterruption(Interruption.ByHitsOnly);
      yield actor.presentFrame(step(poses.KnifeForward, { stop: true }));

      if (actor.swing([cut, null])) {
        yield actor.presentFrame(step(poses.KnifeForward));
        yield actor.presentFrame(step(closing, { milliseconds: 111 }));
      }

      actor.setInterruption(Interruption.ByAnything);
    },

    /** Slashes out, turns around and slashes back. */
    *crossSlash(): UnitSequence {
      const slash = hits.outerStrike;

      actor.sound(mafiosoOuterStrike, SoundPriority.mafiosoStrike, 'the mafioso slashes');
      actor.setInterruption(Interruption.ByHitsOnly);
      actor.face('partner');
      yield actor.presentFrame(step(poses.BladeOverhead, { stop: true }));

      if (actor.swing(crossing)) {
        actor.strike(slash);
        yield actor.presentFrame(step(poses.BladeRaised));
        yield actor.presentFrame(step(poses.KnifeRetracted));
        yield actor.presentFrame(step(poses.StrikeRecover));
        actor.face('partner');
        actor.face('reverse');
        yield actor.presentFrame(step(poses.StrikeRecover));
        yield actor.presentFrame(step(poses.KnifeRetracted));
        actor.strike(slash);
        yield actor.presentFrame(step(poses.BladeRaised));
        yield actor.presentFrame(step(poses.BladeOverhead));
      }

      actor.setInterruption(Interruption.ByAnything);
    },

    *fastWalk(): UnitSequence {
      yield actor.presentFrame(
        step(poses.WalkWide, { milliseconds: 111, ground: true, speed: 4.5 }),
      );
      yield actor.presentFrame(step(poses.WalkUpright, { milliseconds: 111 }));
      yield actor.presentFrame(step(poses.WalkStep, { milliseconds: 111 }));
    },
  });

  return actor;
});

/** The mafioso carries his knife in the same picture as his body. */
export const mafioso = enemy({
  name: UnitKind.Mafioso,
  poses: sheet,
  // Two entries that differ in side, health (3 and 4) and timeout (40 and 30).
  enters: {
    right: { health: 3, timeoutMilliseconds: 35556 },
    left: { health: 4, timeoutMilliseconds: 26667 },
  },
  hits,
  unit: () => mafiosoUnit,
});
