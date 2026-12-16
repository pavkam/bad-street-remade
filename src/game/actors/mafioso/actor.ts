import { standardWalk } from '../combat/locomotion.js';
import { COMBAT_MOVES } from '../shared/combat-moves.js';
import { moves } from './moves.js';
import { type ActionSelection, ActorSignal, Impact, SpawnBehavior } from '../action.js';
import { Facing } from '../../playfield/motion-rules.js';
import type { ActorSequence, BehaviorFactory, Starts } from '../actor.js';
import { CombatantActor } from '../combatant.js';
import { Interruption } from '../../playfield/slots.js';

/** What decides this enemy's choices; odds are percent: `chance(45)` is true in 45 rolls of a hundred. */
export const choices = {
  nearAttack: {
    /** He lets the player pass without attacking. */
    declinePercent: 45,
  },
  patrol: {
    /** At the end of a lap he keeps his heading; otherwise he turns around. */
    keepHeadingPercent: 75,
    /** A lap ends in an attack instead of patrolling on. */
    attackPercent: 55,
    /** He skips the follow-up second strike. */
    skipSecondStrikePercent: 20,
    /** Laps patrolled, in all, before he leaves. */
    patrolLaps: 9,
  },
  slowAttack: {
    /** He skips the repeated fourth strikes. */
    skipRepeatsPercent: 75,
  },
  briefInterruption: {
    /** He skips the flinch. */
    skipFlinchPercent: 25,
  },
} as const;

/** Owns its behavior methods and mutable action context. */
export class MafiosoActor extends CombatantActor {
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
    const move = COMBAT_MOVES.staggerReaction;

    this.react('always', () => !this.partnerCommandMatches(), {
      create: () => this.refreshInput(),
    });
    this.face('attacker');
    this.loseStamina(move.healthCost);
    this.award(move.scoreAward);
    this.alignPartnerAnchor(move.alignPose);
    yield this.presentFrame(move.struck);
    yield* this.playSteps(move.steps);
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
    const move = moves.nearAttack;

    yield this.presentFrame(move.windUp);

    if (!this.chance(choices.nearAttack.declinePercent)) {
      yield this.presentFrame(move.reach);
      yield* this.upperThrust();
      yield this.presentFrame(move.recover);
    }

    yield this.refresh();
  }

  protected *patrol(): ActorSequence {
    const move = moves.patrol;

    this.face('partner');

    for (;;) {
      yield* standardWalk(this);
      yield* standardWalk(this);

      if (!this.chance(choices.patrol.keepHeadingPercent)) {
        this.face('reverse');
      }

      if (this.chance(choices.patrol.attackPercent)) {
        yield this.presentFrame(move.windUp);
        yield* this.overheadSwing();
        yield this.presentFrame(move.afterOverheadSwing);

        if (!this.chance(choices.patrol.skipSecondStrikePercent)) {
          yield* this.upperThrust();
        }
      } else if (!this.carriedCountLeft(choices.patrol.patrolLaps)) {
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
      yield this.presentFrame(moves.enterBladeUp.hold);
    }

    yield this.refresh();
  }

  protected *marginAttack(): ActorSequence {
    const move = moves.marginAttack;

    this.face('partner');
    yield this.presentFrame(move.raiseBlade);
    yield this.presentFrame(move.closeIn);
    yield* this.upperThrust();
    yield this.presentFrame(move.afterUpperThrust);
    yield* this.overheadSwing();
    yield this.presentFrame(move.afterOverheadSwing);
    this.face('partner');
    yield* this.lowerThrust();

    do {
      yield* this.crossSlash();
    } while (this.carriedCountLeft(move.crossSlashes));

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
    const move = moves.fastAttack;

    yield this.presentFrame(move.windUp);
    yield* this.upperThrust();
    yield* this.overheadSwing();
    this.face('reverse');
    yield this.presentFrame(move.turnAround);
    yield* this.lowerThrust();
    yield* this.upperThrust();
    yield this.presentFrame(move.recover);
    this.face('partner');
    this.face('reverse');

    do {
      yield* this.fastWalk();
    } while (this.carriedCountLeft(move.retreatWalks));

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
    const move = moves.slowAttack;

    yield this.presentFrame(move.windUp);
    yield* this.upperThrust();
    yield this.presentFrame(move.afterUpperThrust);
    yield* this.overheadSwing();
    yield this.presentFrame(move.afterOverheadSwing);
    yield* this.upperThrust();

    if (!this.chance(choices.slowAttack.skipRepeatsPercent)) {
      do {
        yield* this.crossSlash();
      } while (this.carriedCountLeft(move.crossSlashes));
    }

    this.face('partner');
    this.face('reverse');

    do {
      yield* this.fastWalk();
    } while (this.carriedCountLeft(move.retreatWalks));

    yield this.refresh();
  }

  protected *repeatedApproach(): ActorSequence {
    yield* this.chase(() => this.repeatedAttack());
  }

  protected *repeatedAttack(): ActorSequence {
    const move = moves.repeatedAttack;

    yield this.presentFrame(move.windUp);
    yield* this.upperThrust();
    yield this.presentFrame(move.afterUpperThrust);
    yield* this.overheadSwing();
    yield this.presentFrame(move.afterOverheadSwing);
    this.face('partner');
    yield* this.lowerThrust();

    do {
      yield* this.crossSlash();
    } while (this.carriedCountLeft(move.crossSlashes));

    yield this.refresh();
  }

  protected *briefInterruption(): ActorSequence {
    this.setInterruption(Interruption.ByNothing);
    const move = moves.briefInterruption;

    if (!this.chance(choices.briefInterruption.skipFlinchPercent)) {
      this.face('partner');

      yield* this.presentFrames(move.flinch);
    }

    yield this.presentFrame(move.recover);
    this.setInterruption(Interruption.ByAnything);
    yield this.resume();
  }

  protected *overheadSwing(): ActorSequence {
    const move = moves.overheadSwing;

    this.sound(move.strikeCue);
    this.setInterruption(Interruption.ByHitsOnly);
    yield this.presentFrame(move.windUp);
    this.strike(move.hit);
    yield this.presentFrame(move.swing);

    if (this.launch(move.blade)) {
      yield* this.presentFrames(move.followThrough);
    }

    this.setInterruption(Interruption.ByAnything);
  }

  protected *upperThrust(): ActorSequence {
    yield* this.thrust(moves.upperThrust);
  }

  protected *lowerThrust(): ActorSequence {
    yield* this.thrust(moves.lowerThrust);
  }

  /** The second and third strikes differ only in the blade's impact and the closing pose. */
  protected *thrust(move: typeof moves.upperThrust | typeof moves.lowerThrust): ActorSequence {
    this.sound(move.strikeCue);
    this.setInterruption(Interruption.ByHitsOnly);
    yield this.presentFrame(move.thrust);

    if (this.launch(move.blade)) {
      yield* this.presentFrames(move.followThrough);
    }

    this.setInterruption(Interruption.ByAnything);
  }

  protected *crossSlash(): ActorSequence {
    const move = moves.crossSlash;

    this.sound(move.strikeCue);
    this.setInterruption(Interruption.ByHitsOnly);
    this.face('partner');
    yield this.presentFrame(move.windUp);

    if (this.launch(move.blade)) {
      this.strike(move.hit);

      yield* this.presentFrames(move.slashOut);

      this.face('partner');
      this.face('reverse');

      yield* this.presentFrames(move.turnBack);

      this.strike(move.hit);

      yield* this.presentFrames(move.slashBack);
    }

    this.setInterruption(Interruption.ByAnything);
  }

  protected *fastWalk(): ActorSequence {
    yield* this.presentFrames(moves.fastWalk.stride);
  }
}
