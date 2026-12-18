import type { BlowPrice } from './index.js';
import { mafiosoBlade } from '../projectiles/mafioso-blade.js';
import { UnitKind } from '../kinds.js';
import { Facing } from '../facing.js';
import { Interruption } from '../state.js';
import { mafiosoMiddleStrike, mafiosoOuterStrike } from '../../sounds/index.js';
import { SoundPriority } from '../sound-priority.js';
import { type ActionSelection, SpawnBehavior, type Starts } from '../action.js';
import { UnitSignal } from '../signal.js';
import { Impact } from '../impact.js';
import { standardWalk } from './walks.js';
import { sheet as playerSheet } from '../player/poses.js';
import { Fighter } from './fighter.js';
import { enemy } from '../declaration.js';
import { hit } from '../hit.js';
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

/** Walks at the player with a knife, in one of six ways, and strikes with the sequence of cuts that goes with it. */
class Mafioso extends Fighter {
  static readonly hits = {
    /** The swing over his head and the slashes; what his blade does is the blade's. */
    outerStrike: hit(Impact.Combination, { height: 86, near: 30, far: 60, damage: 1 }),
  };

  protected override readonly starts: Starts = {
    [SpawnBehavior.Default]: () => this.approach(),
    [SpawnBehavior.Patrol]: () => this.patrol(),
    [SpawnBehavior.FastApproach]: {
      play: () => this.fastApproach(),
      policy: { allowsLinkedFollowup: false },
    },
    [SpawnBehavior.MarginApproach]: {
      play: () => this.enterBladeUp(),
      policy: { facingOnRefresh: Facing.Left },
    },
    [SpawnBehavior.SlowApproach]: {
      play: () => this.slowApproach(),
      policy: { facingOnRefresh: Facing.Left },
    },
    [SpawnBehavior.RepeatedApproach]: {
      play: () => this.repeatedApproach(),
      policy: { facingOnRefresh: Facing.Right },
    },
  };

  override answerToImpact(impact: Impact): ActionSelection | undefined {
    switch (impact) {
      case Impact.Stagger:
        return this.reaction(this.staggerReaction.bind(this), 'impact:Stagger');
      default:
        return super.answerToImpact(impact);
    }
  }

  override answerToSignal(signal: UnitSignal): ActionSelection | undefined {
    switch (signal) {
      case UnitSignal.Jump:
        return this.select(this.briefInterruption.bind(this), 'signal:Jump', {
          facingOnRefresh: Facing.Right,
        });
      default:
        return super.answerToSignal(signal);
    }
  }

  protected *staggerReaction(): UnitSequence {
    this.react('always', () => !this.partnerCommandMatches(), {
      create: () => this.refreshInput(),
    });
    this.face('attacker');
    this.payBlow(STAGGER);
    this.alignPartnerAnchor(playerSheet.poses.StrikeExtended);
    yield this.presentFrame(step(poses.KnifeLow, { ground: true }));
    yield* this.playSteps([
      { frame: step(poses.WalkWide, { milliseconds: 111 }), shiftBefore: 14 },
      { frame: step(poses.KnifeLow, { milliseconds: 167 }), shiftBefore: -14 },
      { frame: step(poses.WalkWide, { milliseconds: 167 }), shiftBefore: 14 },
      { frame: step(poses.WalkWide, { milliseconds: 167 }), shiftBefore: 5 },
    ]);
    yield this.refresh();
  }

  protected *refreshInput(): UnitSequence {
    yield this.refresh();
  }

  protected *approach(): UnitSequence {
    this.face('partner');
    this.face('reverse');
    yield* standardWalk(this);
    yield* standardWalk(this);
    this.react('interruptible', () => this.isPlayerWithinStageReach(), {
      create: () => this.nearAttack(),
    });

    for (;;) {
      this.face('partner');
      yield* standardWalk(this);
    }
  }

  protected *nearAttack(): UnitSequence {
    yield this.presentFrame(step(poses.WalkWide, { milliseconds: 111, stop: true }));

    if (!this.chance(DECLINE_PERCENT)) {
      yield this.presentFrame(step(poses.WalkWide, { milliseconds: 222 }));
      yield* this.upperThrust();
      yield this.presentFrame(step(poses.WalkWide, { milliseconds: 111 }));
    }

    yield this.refresh();
  }

  protected *patrol(): UnitSequence {
    this.face('partner');

    for (;;) {
      yield* standardWalk(this);
      yield* standardWalk(this);

      if (!this.chance(KEEP_HEADING_PERCENT)) {
        this.face('reverse');
      }

      if (this.chance(ATTACK_PERCENT)) {
        yield this.presentFrame(step(poses.WalkWide, { milliseconds: 167, stop: true }));
        yield* this.overheadSwing();
        yield this.presentFrame(step(poses.WalkWide, { milliseconds: 111 }));

        if (!this.chance(SKIP_SECOND_STRIKE_PERCENT)) {
          yield* this.upperThrust();
        }
      } else if (!this.carriedCountLeft(PATROL_LAPS)) {
        yield this.refresh();

        return;
      }
    }
  }

  protected *enterBladeUp(): UnitSequence {
    this.react('interruptible', () => this.isPlayerWithinMarginalReach(), {
      create: () => this.marginAttack(),
    });

    const beyondEntryLimit = this.isBeyondEntryLimit();

    this.face('partner');

    if (beyondEntryLimit) {
      yield* this.fastWalk();
    } else {
      yield this.presentFrame(step(poses.BladeOverhead, { milliseconds: 222, stop: true }));
    }

    yield this.refresh();
  }

  protected *marginAttack(): UnitSequence {
    this.face('partner');
    yield this.presentFrame(step(poses.BladeRaised, { stop: true }));
    yield this.presentFrame(step(poses.WalkWide, { stop: true }));
    yield* this.upperThrust();
    yield this.presentFrame(step(poses.WalkWide));
    yield* this.overheadSwing();
    yield this.presentFrame(step(poses.WalkWide));
    this.face('partner');
    yield* this.lowerThrust();

    do {
      yield* this.crossSlash();
    } while (this.carriedCountLeft(SLASHES));

    yield this.refresh();
  }

  protected *fastApproach(): UnitSequence {
    yield* this.chase(() => this.fastAttack());
  }

  /** Walks fast towards the player, facing it before every stride, and strikes with `attack` once in reach. */
  protected *chase(attack: BehaviorFactory): UnitSequence {
    this.react('interruptible', () => this.isPlayerWithinStageReach(), { create: attack });

    for (;;) {
      this.face('partner');
      yield* this.fastWalk();
    }
  }

  protected *fastAttack(): UnitSequence {
    yield this.presentFrame(step(poses.WalkWide, { milliseconds: 167, stop: true }));
    yield* this.upperThrust();
    yield* this.overheadSwing();
    this.face('reverse');
    yield this.presentFrame(step(poses.WalkWide, { milliseconds: 222, stop: true }));
    yield* this.lowerThrust();
    yield* this.upperThrust();
    yield this.presentFrame(step(poses.WalkWide, { milliseconds: 167 }));
    this.face('partner');
    this.face('reverse');

    do {
      yield* this.fastWalk();
    } while (this.carriedCountLeft(RETREAT_WALKS));

    yield this.refresh();
  }

  protected *slowApproach(): UnitSequence {
    this.react('interruptible', () => this.isPlayerWithinStageReach(), {
      create: () => this.slowAttack(),
    });

    for (;;) {
      yield* this.fastWalk();
      this.face('partner');
    }
  }

  protected *slowAttack(): UnitSequence {
    yield this.presentFrame(step(poses.WalkWide, { stop: true }));
    yield* this.upperThrust();
    yield this.presentFrame(step(poses.WalkWide));
    yield* this.overheadSwing();
    yield this.presentFrame(step(poses.WalkWide, { milliseconds: 111 }));
    yield* this.upperThrust();

    if (!this.chance(SKIP_SLASHES_PERCENT)) {
      do {
        yield* this.crossSlash();
      } while (this.carriedCountLeft(SLOW_SLASHES));
    }

    this.face('partner');
    this.face('reverse');

    do {
      yield* this.fastWalk();
    } while (this.carriedCountLeft(RETREAT_WALKS));

    yield this.refresh();
  }

  protected *repeatedApproach(): UnitSequence {
    yield* this.chase(() => this.repeatedAttack());
  }

  protected *repeatedAttack(): UnitSequence {
    yield this.presentFrame(step(poses.WalkWide, { stop: true }));
    yield* this.upperThrust();
    yield this.presentFrame(step(poses.WalkWide));
    yield* this.overheadSwing();
    yield this.presentFrame(step(poses.WalkWide));
    this.face('partner');
    yield* this.lowerThrust();

    do {
      yield* this.crossSlash();
    } while (this.carriedCountLeft(SLASHES));

    yield this.refresh();
  }

  /** A jump startles him; then he goes on with what he was doing. */
  protected *briefInterruption(): UnitSequence {
    this.setInterruption(Interruption.ByNothing);

    if (!this.chance(SKIP_FLINCH_PERCENT)) {
      this.face('partner');
      yield this.presentFrame(step(poses.KnifeLow, { milliseconds: 222 }));
      yield this.presentFrame(step(poses.KnifeLow, { milliseconds: 222 }));
    }

    yield this.presentFrame(step(poses.WalkWide));
    this.setInterruption(Interruption.ByAnything);
    yield this.resume();
  }

  /** Throws the blade of a strike out ahead of him; it cuts by itself (MafiosoBlade). */
  private launchBlade(cut: SpawnBehavior): boolean {
    return this.launch({
      kind: UnitKind.MafiosoBlade,
      behavior: cut,
      xOffset: 48,
      yOffset: -1,
      inheritFacing: true,
    });
  }

  /** The blade is thrown once the swing is under way. */
  protected *overheadSwing(): UnitSequence {
    this.sound(mafiosoOuterStrike, SoundPriority.mafiosoStrike, 'the mafioso swings');
    this.setInterruption(Interruption.ByHitsOnly);
    yield this.presentFrame(step(poses.BladeOverhead, { milliseconds: 111, stop: true }));
    this.strike(Mafioso.hits.outerStrike);
    yield this.presentFrame(step(poses.BladeRaised));

    if (this.launchBlade(SpawnBehavior.Default)) {
      yield this.presentFrame(step(poses.BladeRaised));
      yield this.presentFrame(step(poses.KnifeRetracted, { milliseconds: 111 }));
      yield this.presentFrame(step(poses.StrikeRecover, { milliseconds: 111 }));
    }

    this.setInterruption(Interruption.ByAnything);
  }

  protected *upperThrust(): UnitSequence {
    yield* this.thrust(SpawnBehavior.UpperImpact, poses.KnifeRetracted);
  }

  protected *lowerThrust(): UnitSequence {
    yield* this.thrust(SpawnBehavior.LowerImpact, poses.StrikeRecover);
  }

  private *thrust(cut: SpawnBehavior, closing: Pose): UnitSequence {
    this.sound(mafiosoMiddleStrike, SoundPriority.mafiosoStrike, 'the mafioso thrusts');
    this.setInterruption(Interruption.ByHitsOnly);
    yield this.presentFrame(step(poses.KnifeForward, { stop: true }));

    if (this.launchBlade(cut)) {
      yield this.presentFrame(step(poses.KnifeForward));
      yield this.presentFrame(step(closing, { milliseconds: 111 }));
    }

    this.setInterruption(Interruption.ByAnything);
  }

  /** Slashes out, turns around and slashes back. */
  protected *crossSlash(): UnitSequence {
    const slash = Mafioso.hits.outerStrike;

    this.sound(mafiosoOuterStrike, SoundPriority.mafiosoStrike, 'the mafioso slashes');
    this.setInterruption(Interruption.ByHitsOnly);
    this.face('partner');
    yield this.presentFrame(step(poses.BladeOverhead, { stop: true }));

    if (this.launchBlade(SpawnBehavior.CrossingImpact)) {
      this.strike(slash);
      yield this.presentFrame(step(poses.BladeRaised));
      yield this.presentFrame(step(poses.KnifeRetracted));
      yield this.presentFrame(step(poses.StrikeRecover));
      this.face('partner');
      this.face('reverse');
      yield this.presentFrame(step(poses.StrikeRecover));
      yield this.presentFrame(step(poses.KnifeRetracted));
      this.strike(slash);
      yield this.presentFrame(step(poses.BladeRaised));
      yield this.presentFrame(step(poses.BladeOverhead));
    }

    this.setInterruption(Interruption.ByAnything);
  }

  protected *fastWalk(): UnitSequence {
    yield this.presentFrame(step(poses.WalkWide, { milliseconds: 111, ground: true, speed: 4.5 }));
    yield this.presentFrame(step(poses.WalkUpright, { milliseconds: 111 }));
    yield this.presentFrame(step(poses.WalkStep, { milliseconds: 111 }));
  }
}

/** The mafioso: it walks at the player and strikes with a knife, whose blade is a kind of its own. */
export const mafioso = enemy({
  name: UnitKind.Mafioso,
  poses: sheet,
  // Two entries that differ in side, health (3 and 4) and timeout (40 and 30).
  enters: {
    right: { health: 3, timeoutMilliseconds: 35556 },
    left: { health: 4, timeoutMilliseconds: 26667 },
  },
  companions: [mafiosoBlade],
  unit: () => Mafioso,
});
