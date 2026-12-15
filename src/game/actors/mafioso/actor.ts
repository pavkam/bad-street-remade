import { standardExit, standardWalk } from '../combat/locomotion.js';
import { COMBAT_MOVES } from '../shared/combat-moves.js';
import { moves } from './moves.js';
import { ActionMode, type ActionSelection, ActorSignal, Impact, SpawnBehavior } from '../action.js';
import { Facing } from '../../entities/motion-rules.js';
import type { ActorSequence } from '../actor.js';
import { CombatantActor } from '../combatant.js';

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
        throw new Error(`Unsupported initial behavior: ${mode}`);
    }
  }

  override impactResponse(impact: Impact): ActionSelection {
    switch (impact) {
      case Impact.Stagger:
        return this.select(this.staggerReaction.bind(this), 'impact:Stagger');
      default:
        return super.impactResponse(impact);
    }
  }

  override signalResponse(signal: ActorSignal): ActionSelection {
    switch (signal) {
      case ActorSignal.Jump:
        return this.select(this.briefInterruption.bind(this), 'signal:Jump', {
          facingOnRefresh: Facing.Right,
        });
      default:
        return super.signalResponse(signal);
    }
  }

  protected override timeoutResponse(): ActionSelection {
    return this.select(() => standardExit(this), 'timeout', {
      facingOnRefresh: Facing.Left,
    });
  }

  protected *staggerReaction(): ActorSequence {
    const move = COMBAT_MOVES.staggerReaction;

    this.react('always', () => !this.linkedCommandMatches(), {
      create: () => this.refreshInput(),
    });
    this.state.actionMode = ActionMode.Locked;
    this.face('attacker');
    this.hurt(move.healthCost);
    this.award(move.scoreAward);
    this.alignLinkedAnchor(move.alignShift);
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

    if (!this.randomAtLeast(move.declineThreshold)) {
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

      if (!this.randomAtLeast(move.keepHeadingThreshold)) {
        this.face('reverse');
      }

      if (this.randomAtLeast(move.attackThreshold)) {
        yield this.presentFrame(move.windUp);
        yield* this.firstStrike();
        yield this.presentFrame(move.afterFirstStrike);

        if (!this.randomAtLeast(move.skipSecondStrikeThreshold)) {
          yield* this.secondStrike();
        }
      } else if (!this.repeat(move.patrolLaps)) {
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
    } while (this.repeat(move.fourthStrikeRepeats));

    yield this.refresh();
  }

  protected *fastApproach(): ActorSequence {
    this.react('interruptible', () => this.isPlayerWithinStageReach(), {
      create: () => this.fastAttack(),
    });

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
    } while (this.repeat(move.retreatWalks));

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

    if (!this.randomAtLeast(move.skipRepeatsThreshold)) {
      do {
        yield* this.fourthStrike();
      } while (this.repeat(move.fourthStrikeRepeats));
    }

    this.face('linked');
    this.face('reverse');

    do {
      yield* this.fastWalk();
    } while (this.repeat(move.retreatWalks));

    yield this.refresh();
  }

  protected *repeatedApproach(): ActorSequence {
    this.react('interruptible', () => this.isPlayerWithinStageReach(), {
      create: () => this.repeatedAttack(),
    });

    for (;;) {
      this.face('linked');
      yield* this.fastWalk();
    }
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
    } while (this.repeat(move.fourthStrikeRepeats));

    yield this.refresh();
  }

  protected *briefInterruption(): ActorSequence {
    const move = moves.briefInterruption;

    this.state.actionMode = ActionMode.Locked;

    if (!this.randomAtLeast(move.skipFlinchThreshold)) {
      this.face('linked');

      yield* this.presentFrames(move.flinch);
    }

    yield this.presentFrame(move.recover);
    this.state.actionMode = ActionMode.Interruptible;
    yield this.resume();
  }

  protected *firstStrike(): ActorSequence {
    const move = moves.firstStrike;

    this.sound(move.strikeCue);
    this.state.actionMode = ActionMode.ForcedOnly;
    yield this.presentFrame(move.windUp);
    this.interact(move.hit);
    yield this.presentFrame(move.swing);

    if (this.spawn(move.blade)) {
      yield* this.presentFrames(move.followThrough);
    }

    this.state.actionMode = ActionMode.Interruptible;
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
    this.state.actionMode = ActionMode.ForcedOnly;
    yield this.presentFrame(move.thrust);

    if (this.spawn(move.blade)) {
      yield* this.presentFrames(move.followThrough);
    }

    this.state.actionMode = ActionMode.Interruptible;
  }

  protected *fourthStrike(): ActorSequence {
    const move = moves.fourthStrike;

    this.sound(move.strikeCue);
    this.state.actionMode = ActionMode.ForcedOnly;
    this.face('linked');
    yield this.presentFrame(move.windUp);

    if (this.spawn(move.blade)) {
      this.interact(move.hit);

      yield* this.presentFrames(move.slashOut);

      this.face('linked');
      this.face('reverse');

      yield* this.presentFrames(move.turnBack);

      this.interact(move.hit);

      yield* this.presentFrames(move.slashBack);
    }

    this.state.actionMode = ActionMode.Interruptible;
  }

  protected *fastWalk(): ActorSequence {
    yield* this.presentFrames(moves.fastWalk.stride);
  }
}
