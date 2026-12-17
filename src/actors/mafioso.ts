import { ActorKind } from './kinds.js';
import { ActorSize } from './actor-size.js';
import { Facing } from './facing.js';
import { Interruption } from './slots.js';
import { SoundPriority } from './sound-priority.js';
import { mafiosoMiddleStrike, mafiosoOuterStrike } from '../sounds/index.js';
import { type ActionSelection, ActorSignal, Impact, SpawnBehavior } from './action.js';
import type { ActorSequence, BehaviorFactory, Starts } from './actor.js';
import { type BlowPrice, payBlow } from './combat/knockback.js';
import { standardWalk } from './combat/locomotion.js';
import { sheet as playerSheet } from './player/poses.js';
import { CombatantActor } from './combatant.js';
import { EffectActor } from './effect.js';
import { companion, enemy } from './enemy.js';
import { hit, InteractionId } from './interactions.js';
import { Band, UNTOUCHABLE } from './shared/bodies.js';
import { step } from './shared/frames.js';
import { type Pose, poseSheet } from './shared/pose-sheet.js';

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

const bladeSheet = poseSheet('mafioso-blade', {
  Horizontal: {
    anchor: 24,
    hurt: UNTOUCHABLE,
    bottomInset: 32,
  },
  Diagonal: { anchor: 24, hurt: UNTOUCHABLE, bottomInset: 2 },
});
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
class MafiosoActor extends CombatantActor {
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

  override impactResponse(impact: Impact): ActionSelection | undefined {
    switch (impact) {
      case Impact.Stagger:
        return this.reaction(this.staggerReaction.bind(this), 'impact:Stagger');
      default:
        return super.impactResponse(impact);
    }
  }

  override signalResponse(signal: ActorSignal): ActionSelection | undefined {
    switch (signal) {
      case ActorSignal.Jump:
        return this.select(this.briefInterruption.bind(this), 'signal:Jump', {
          facingOnRefresh: Facing.Right,
        });
      default:
        return super.signalResponse(signal);
    }
  }

  protected *staggerReaction(): ActorSequence {
    this.react('always', () => !this.partnerCommandMatches(), {
      create: () => this.refreshInput(),
    });
    this.face('attacker');
    payBlow(this, STAGGER);
    this.alignPartnerAnchor(playerSheet.poses.StrikeExtended);
    yield this.presentFrame(step(poses.KnifeLow, { ground: true }));
    yield* this.playSteps([
      { frame: step(poses.WalkWide, { hold: 2 }), shiftBefore: 14 },
      { frame: step(poses.KnifeLow, { hold: 3 }), shiftBefore: -14 },
      { frame: step(poses.WalkWide, { hold: 3 }), shiftBefore: 14 },
      { frame: step(poses.WalkWide, { hold: 3 }), shiftBefore: 5 },
    ]);
    yield this.refresh();
  }

  protected *refreshInput(): ActorSequence {
    yield this.refresh();
  }

  protected *approach(): ActorSequence {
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

  protected *nearAttack(): ActorSequence {
    yield this.presentFrame(step(poses.WalkWide, { hold: 2, stop: true }));

    if (!this.chance(DECLINE_PERCENT)) {
      yield this.presentFrame(step(poses.WalkWide, { hold: 4 }));
      yield* this.upperThrust();
      yield this.presentFrame(step(poses.WalkWide, { hold: 2 }));
    }

    yield this.refresh();
  }

  protected *patrol(): ActorSequence {
    this.face('partner');

    for (;;) {
      yield* standardWalk(this);
      yield* standardWalk(this);

      if (!this.chance(KEEP_HEADING_PERCENT)) {
        this.face('reverse');
      }

      if (this.chance(ATTACK_PERCENT)) {
        yield this.presentFrame(step(poses.WalkWide, { hold: 3, stop: true }));
        yield* this.overheadSwing();
        yield this.presentFrame(step(poses.WalkWide, { hold: 2 }));

        if (!this.chance(SKIP_SECOND_STRIKE_PERCENT)) {
          yield* this.upperThrust();
        }
      } else if (!this.carriedCountLeft(PATROL_LAPS)) {
        yield this.refresh();

        return;
      }
    }
  }

  protected *enterBladeUp(): ActorSequence {
    this.react('interruptible', () => this.isPlayerWithinMarginalReach(), {
      create: () => this.marginAttack(),
    });

    const beyondEntryLimit = this.isBeyondEntryLimit();

    this.face('partner');

    if (beyondEntryLimit) {
      yield* this.fastWalk();
    } else {
      yield this.presentFrame(step(poses.BladeOverhead, { hold: 4, stop: true }));
    }

    yield this.refresh();
  }

  protected *marginAttack(): ActorSequence {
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

  protected *fastApproach(): ActorSequence {
    yield* this.chase(() => this.fastAttack());
  }

  /** Walks fast towards the player, facing it before every stride, and strikes with `attack` once in reach. */
  protected *chase(attack: BehaviorFactory): ActorSequence {
    this.react('interruptible', () => this.isPlayerWithinStageReach(), { create: attack });

    for (;;) {
      this.face('partner');
      yield* this.fastWalk();
    }
  }

  protected *fastAttack(): ActorSequence {
    yield this.presentFrame(step(poses.WalkWide, { hold: 3, stop: true }));
    yield* this.upperThrust();
    yield* this.overheadSwing();
    this.face('reverse');
    yield this.presentFrame(step(poses.WalkWide, { hold: 4, stop: true }));
    yield* this.lowerThrust();
    yield* this.upperThrust();
    yield this.presentFrame(step(poses.WalkWide, { hold: 3 }));
    this.face('partner');
    this.face('reverse');

    do {
      yield* this.fastWalk();
    } while (this.carriedCountLeft(RETREAT_WALKS));

    yield this.refresh();
  }

  protected *slowApproach(): ActorSequence {
    this.react('interruptible', () => this.isPlayerWithinStageReach(), {
      create: () => this.slowAttack(),
    });

    for (;;) {
      yield* this.fastWalk();
      this.face('partner');
    }
  }

  protected *slowAttack(): ActorSequence {
    yield this.presentFrame(step(poses.WalkWide, { stop: true }));
    yield* this.upperThrust();
    yield this.presentFrame(step(poses.WalkWide));
    yield* this.overheadSwing();
    yield this.presentFrame(step(poses.WalkWide, { hold: 2 }));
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

  protected *repeatedApproach(): ActorSequence {
    yield* this.chase(() => this.repeatedAttack());
  }

  protected *repeatedAttack(): ActorSequence {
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
  protected *briefInterruption(): ActorSequence {
    this.setInterruption(Interruption.ByNothing);

    if (!this.chance(SKIP_FLINCH_PERCENT)) {
      this.face('partner');
      yield this.presentFrame(step(poses.KnifeLow, { hold: 4 }));
      yield this.presentFrame(step(poses.KnifeLow, { hold: 4 }));
    }

    yield this.presentFrame(step(poses.WalkWide));
    this.setInterruption(Interruption.ByAnything);
    yield this.resume();
  }

  /** Throws the blade of a strike out ahead of him; it cuts by itself (MafiosoBladeActor). */
  private launchBlade(cut: SpawnBehavior): boolean {
    return this.launch({
      kind: ActorKind.MafiosoBlade,
      behavior: cut,
      xOffset: 48,
      yOffset: -1,
      inheritFacing: true,
    });
  }

  /** The blade is thrown once the swing is under way. */
  protected *overheadSwing(): ActorSequence {
    this.sound(mafiosoOuterStrike, SoundPriority.mafiosoStrike, 'the mafioso swings');
    this.setInterruption(Interruption.ByHitsOnly);
    yield this.presentFrame(step(poses.BladeOverhead, { hold: 2, stop: true }));
    this.strike({ definition: InteractionId.OuterStrike, contactAhead: null });
    yield this.presentFrame(step(poses.BladeRaised));

    if (this.launchBlade(SpawnBehavior.Default)) {
      yield this.presentFrame(step(poses.BladeRaised));
      yield this.presentFrame(step(poses.KnifeRetracted, { hold: 2 }));
      yield this.presentFrame(step(poses.StrikeRecover, { hold: 2 }));
    }

    this.setInterruption(Interruption.ByAnything);
  }

  protected *upperThrust(): ActorSequence {
    yield* this.thrust(SpawnBehavior.UpperImpact, poses.KnifeRetracted);
  }

  protected *lowerThrust(): ActorSequence {
    yield* this.thrust(SpawnBehavior.LowerImpact, poses.StrikeRecover);
  }

  private *thrust(cut: SpawnBehavior, closing: Pose): ActorSequence {
    this.sound(mafiosoMiddleStrike, SoundPriority.mafiosoStrike, 'the mafioso thrusts');
    this.setInterruption(Interruption.ByHitsOnly);
    yield this.presentFrame(step(poses.KnifeForward, { stop: true }));

    if (this.launchBlade(cut)) {
      yield this.presentFrame(step(poses.KnifeForward));
      yield this.presentFrame(step(closing, { hold: 2 }));
    }

    this.setInterruption(Interruption.ByAnything);
  }

  /** Slashes out, turns around and slashes back. */
  protected *crossSlash(): ActorSequence {
    const slash = { definition: InteractionId.OuterStrike, contactAhead: null };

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

  protected *fastWalk(): ActorSequence {
    yield this.presentFrame(step(poses.WalkWide, { hold: 2, ground: true, speed: 4.5 }));
    yield this.presentFrame(step(poses.WalkUpright, { hold: 2 }));
    yield this.presentFrame(step(poses.WalkStep, { hold: 2 }));
  }
}

const UPPER_CUT = { definition: InteractionId.BladeUpperCut, contactAhead: null } as const;
const LOWER_CUT = { definition: InteractionId.BladeLowerCut, contactAhead: null } as const;

/** How far back along the facing the blade jumps between the two halves of a crossing cut. */
const CROSSING_SHIFT = -80;

/** The blade of one strike. It is gone as soon as the mafioso does something else. */
class MafiosoBladeActor extends EffectActor {
  protected override readonly starts: Starts = {
    [SpawnBehavior.Default]: () => this.doubleLinkedImpact(),
    [SpawnBehavior.UpperImpact]: () => this.upperLinkedImpact(),
    [SpawnBehavior.LowerImpact]: {
      play: () => this.lowerLinkedImpact(),
      policy: { allowsLinkedFollowup: false },
    },
    [SpawnBehavior.CrossingImpact]: () => this.crossingLinkedImpact(),
  };

  protected override *whenDead(): ActorSequence {
    yield* this.crossingLinkedImpact();
  }

  /** The blade vanishes as soon as the swing that spawned it is no longer the owner's command. */
  private beginLinkedImpact(): void {
    this.react('always', () => !this.partnerCommandMatches(), {
      create: () => this.finishCrossingImpact(),
    });
  }

  protected *doubleLinkedImpact(): ActorSequence {
    this.setInterruption(Interruption.ByNothing);
    this.beginLinkedImpact();
    yield* this.upperCut();
    yield* this.lowerCut();
    yield this.remove();
  }

  protected *upperLinkedImpact(): ActorSequence {
    this.setInterruption(Interruption.ByNothing);
    this.beginLinkedImpact();
    yield* this.upperCut();
    yield this.remove();
  }

  protected *lowerLinkedImpact(): ActorSequence {
    this.setInterruption(Interruption.ByNothing);
    this.beginLinkedImpact();
    yield* this.lowerCut();
    yield this.remove();
  }

  private *upperCut(): ActorSequence {
    this.strike(UPPER_CUT);
    yield this.presentFrame(step(bladeSheet.poses.Horizontal));
    yield this.presentFrame(step(bladeSheet.poses.Horizontal));
  }

  private *lowerCut(): ActorSequence {
    this.strike(LOWER_CUT);
    yield this.presentFrame(step(bladeSheet.poses.Diagonal));
    yield this.presentFrame(step(bladeSheet.poses.Diagonal));
  }

  /** Cuts across the player, jumps back, turns round and cuts again. */
  protected *crossingLinkedImpact(): ActorSequence {
    this.setInterruption(Interruption.ByNothing);
    this.beginLinkedImpact();
    this.strike(UPPER_CUT);
    yield this.presentFrame(step(bladeSheet.poses.Horizontal));
    this.strike(LOWER_CUT);
    yield this.presentFrame(step(bladeSheet.poses.Diagonal));
    this.nudge(CROSSING_SHIFT);
    this.face('reverse');
    this.strike(LOWER_CUT);
    yield this.presentFrame(step(bladeSheet.poses.Diagonal));
    this.strike(UPPER_CUT);
    yield this.presentFrame(step(bladeSheet.poses.Horizontal));
    yield this.remove();
  }

  protected *finishCrossingImpact(): ActorSequence {
    yield this.remove();
  }
}

/** The mafioso: it walks at the player and strikes with a knife, whose blade is a kind of its own. */
export const mafioso = enemy({
  name: ActorKind.Mafioso,
  size: ActorSize.Ordinary,
  poses: sheet,
  // The original has two entries that differ in side, health (3 and 4) and timeout (40 and 30).
  enters: {
    right: { health: 3, timeoutFrames: 640 },
    left: { health: 4, timeoutFrames: 480 },
  },
  hits: {
    [InteractionId.BladeUpperCut]: hit(Impact.Combination, {
      height: 40,
      near: -20,
      far: 30,
      damage: 1,
    }),
    [InteractionId.BladeLowerCut]: hit(Impact.Combination, {
      height: 32,
      near: -20,
      far: 30,
      damage: 2,
    }),
    [InteractionId.OuterStrike]: hit(Impact.Combination, {
      height: 86,
      near: 30,
      far: 60,
      damage: 1,
    }),
  },
  companions: [
    companion({
      name: ActorKind.MafiosoBlade,
      size: ActorSize.Prop,
      poses: bladeSheet,
      health: 3,
      actor: () => MafiosoBladeActor,
    }),
  ],
  actor: () => MafiosoActor,
});
