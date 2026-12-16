import { GameParameters } from '../../parameters.js';
import { standardWalk } from '../combat/locomotion.js';
import { COMBAT_MOVES } from '../shared/combat-moves.js';
import { moves } from './moves.js';
import {
  type ActionSelection,
  ActorSignal,
  Impact,
  Interruption,
  SpawnBehavior,
} from '../action.js';
import { Facing } from '../../entities/motion-rules.js';
import type { ActorSequence, BehaviorFactory } from '../actor.js';
import { CombatantActor } from '../combatant.js';

/** What decides this enemy's choices (see `GameParameters.enemies`). */
const choices = GameParameters.enemies.mafioso;

/** Owns its behavior methods and mutable action context. */
export class MafiosoActor extends CombatantActor {
  override initialBehavior(mode: SpawnBehavior): ActionSelection {
    switch (mode) {
      case SpawnBehavior.Default:
        return this.select(this.approach.bind(this), 'spawn:default');
      case SpawnBehavior.Patrol:
        return this.select(this.patrol.bind(this), 'spawn:Patrol');
      case SpawnBehavior.FastApproach:
        return this.select(this.fastApproach.bind(this), 'spawn:FastApproach', {
          allowsLinkedFollowup: false,
        });
      case SpawnBehavior.MarginApproach:
        return this.select(this.marginApproach.bind(this), 'spawn:MarginApproach', {
          facingOnRefresh: Facing.Left,
        });
      case SpawnBehavior.SlowApproach:
        return this.select(this.slowApproach.bind(this), 'spawn:SlowApproach', {
          facingOnRefresh: Facing.Left,
        });
      case SpawnBehavior.RepeatedApproach:
        return this.select(this.repeatedApproach.bind(this), 'spawn:RepeatedApproach', {
          facingOnRefresh: Facing.Right,
        });
      default:
        return this.unknownStart(mode);
    }
  }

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
          interruption: Interruption.ByNothing,
          facingOnRefresh: Facing.Right,
        });
      default:
        return super.signalResponse(signal);
    }
  }

  protected *staggerReaction(): ActorSequence {
    const move = COMBAT_MOVES.staggerReaction;

    this.react('always', () => !this.linkedCommandMatches(), {
      create: () => this.refreshInput(),
    });
    this.face('attacker');
    this.loseStamina(move.healthCost);
    this.award(move.scoreAward);
    this.alignLinkedAnchor(move.alignPose);
    yield this.presentFrame(move.struck);
    yield* this.playSteps(move.steps);
    yield this.refresh();
  }

  protected *refreshInput(): ActorSequence {
    yield this.refresh();
  }

  protected *approach(): ActorSequence {
    this.face('linked');
    this.face('reverse');
    yield* standardWalk(this);
    yield* standardWalk(this);
    this.react('interruptible', () => this.isPlayerWithinStageReach(), {
      create: () => this.nearAttack(),
    });

    for (;;) {
      this.face('linked');
      yield* standardWalk(this);
    }
  }

  protected *nearAttack(): ActorSequence {
    const move = moves.nearAttack;

    yield this.presentFrame(move.windUp);

    if (!this.chance(choices.nearAttack.declinePercent)) {
      yield this.presentFrame(move.reach);
      yield* this.secondStrike();
      yield this.presentFrame(move.recover);
    }

    yield this.refresh();
  }

  protected *patrol(): ActorSequence {
    const move = moves.patrol;

    this.face('linked');

    for (;;) {
      yield* standardWalk(this);
      yield* standardWalk(this);

      if (!this.chance(choices.patrol.keepHeadingPercent)) {
        this.face('reverse');
      }

      if (this.chance(choices.patrol.attackPercent)) {
        yield this.presentFrame(move.windUp);
        yield* this.firstStrike();
        yield this.presentFrame(move.afterFirstStrike);

        if (!this.chance(choices.patrol.skipSecondStrikePercent)) {
          yield* this.secondStrike();
        }
      } else if (!this.carriedCountLeft(choices.patrol.patrolLaps)) {
        yield this.refresh();

        return;
      }
    }
  }

  protected *marginApproach(): ActorSequence {
    this.react('interruptible', () => this.isPlayerWithinMarginalReach(), {
      create: () => this.marginAttack(),
    });

    const nearLimit = this.passesEntryLimit();

    this.face('linked');

    if (nearLimit) {
      yield* this.fastWalk();
    } else {
      yield this.presentFrame(moves.marginApproach.hold);
    }

    yield this.refresh();
  }

  protected *marginAttack(): ActorSequence {
    const move = moves.marginAttack;

    this.face('linked');
    yield this.presentFrame(move.raiseBlade);
    yield this.presentFrame(move.closeIn);
    yield* this.secondStrike();
    yield this.presentFrame(move.afterSecondStrike);
    yield* this.firstStrike();
    yield this.presentFrame(move.afterFirstStrike);
    this.face('linked');
    yield* this.thirdStrike();

    do {
      yield* this.fourthStrike();
    } while (this.carriedCountLeft(move.fourthStrikes));

    yield this.refresh();
  }

  protected *fastApproach(): ActorSequence {
    yield* this.chase(() => this.fastAttack());
  }

  /** Walks fast towards the player, facing it before every stride, and strikes with `attack` once in reach. */
  protected *chase(attack: BehaviorFactory): ActorSequence {
    this.react('interruptible', () => this.isPlayerWithinStageReach(), { create: attack });

    for (;;) {
      this.face('linked');
      yield* this.fastWalk();
    }
  }

  protected *fastAttack(): ActorSequence {
    const move = moves.fastAttack;

    yield this.presentFrame(move.windUp);
    yield* this.secondStrike();
    yield* this.firstStrike();
    this.face('reverse');
    yield this.presentFrame(move.turnAround);
    yield* this.thirdStrike();
    yield* this.secondStrike();
    yield this.presentFrame(move.recover);
    this.face('linked');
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
      this.face('linked');
    }
  }

  protected *slowAttack(): ActorSequence {
    const move = moves.slowAttack;

    yield this.presentFrame(move.windUp);
    yield* this.secondStrike();
    yield this.presentFrame(move.afterSecondStrike);
    yield* this.firstStrike();
    yield this.presentFrame(move.afterFirstStrike);
    yield* this.secondStrike();

    if (!this.chance(choices.slowAttack.skipRepeatsPercent)) {
      do {
        yield* this.fourthStrike();
      } while (this.carriedCountLeft(move.fourthStrikes));
    }

    this.face('linked');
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
    yield* this.secondStrike();
    yield this.presentFrame(move.afterSecondStrike);
    yield* this.firstStrike();
    yield this.presentFrame(move.afterFirstStrike);
    this.face('linked');
    yield* this.thirdStrike();

    do {
      yield* this.fourthStrike();
    } while (this.carriedCountLeft(move.fourthStrikes));

    yield this.refresh();
  }

  protected *briefInterruption(): ActorSequence {
    const move = moves.briefInterruption;

    if (!this.chance(choices.briefInterruption.skipFlinchPercent)) {
      this.face('linked');

      yield* this.presentFrames(move.flinch);
    }

    yield this.presentFrame(move.recover);
    this.setInterruption(Interruption.ByAnything);
    yield this.resume();
  }

  protected *firstStrike(): ActorSequence {
    const move = moves.firstStrike;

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

  protected *secondStrike(): ActorSequence {
    yield* this.thrust(moves.secondStrike);
  }

  protected *thirdStrike(): ActorSequence {
    yield* this.thrust(moves.thirdStrike);
  }

  /** The second and third strikes differ only in the blade's impact and the closing pose. */
  protected *thrust(move: typeof moves.secondStrike | typeof moves.thirdStrike): ActorSequence {
    this.sound(move.strikeCue);
    this.setInterruption(Interruption.ByHitsOnly);
    yield this.presentFrame(move.thrust);

    if (this.launch(move.blade)) {
      yield* this.presentFrames(move.followThrough);
    }

    this.setInterruption(Interruption.ByAnything);
  }

  protected *fourthStrike(): ActorSequence {
    const move = moves.fourthStrike;

    this.sound(move.strikeCue);
    this.setInterruption(Interruption.ByHitsOnly);
    this.face('linked');
    yield this.presentFrame(move.windUp);

    if (this.launch(move.blade)) {
      this.strike(move.hit);

      yield* this.presentFrames(move.slashOut);

      this.face('linked');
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
