import { ANIMATION_CONTENT as combatContent } from '../../data/actor-animations/combat.js';
import { MAFIOSO_MOVES } from '../../data/actor-animations/mafioso.js';
import { ActionMode, Facing } from '../game-rules.js';
import { type ActionSelection, ActorSignal, Impact, SpawnBehavior } from './action.js';
import type { ActorSequence } from './actor.js';
import { CombatantActor } from './combatant.js';

/** Owns its behavior methods and mutable action context. */
export class MafiosoActor extends CombatantActor {
  override initialBehavior(mode: SpawnBehavior): ActionSelection {
    switch (mode) {
      case SpawnBehavior.Default:
        return this.select(this.mafiosoApproach.bind(this), 'spawn:default');
      case SpawnBehavior.Patrol:
        return this.select(this.mafiosoPatrol.bind(this), 'spawn:Patrol');
      case SpawnBehavior.FastApproach:
        return this.select(this.mafiosoFastApproach.bind(this), 'spawn:FastApproach', {
          allowsLinkedFollowup: false,
        });
      case SpawnBehavior.MarginApproach:
        return this.select(this.mafiosoMarginApproach.bind(this), 'spawn:MarginApproach', {
          facingOnRefresh: Facing.Left,
        });
      case SpawnBehavior.SlowApproach:
        return this.select(this.mafiosoSlowApproach.bind(this), 'spawn:SlowApproach', {
          facingOnRefresh: Facing.Left,
        });
      case SpawnBehavior.RepeatedApproach:
        return this.select(this.mafiosoRepeatedApproach.bind(this), 'spawn:RepeatedApproach', {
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
    return this.select(this.mafiosoExit.bind(this), 'timeout', {
      facingOnRefresh: Facing.Left,
    });
  }

  protected *staggerReaction(): ActorSequence {
    this.react('always', () => !this.compareLinkedEntityCommand().matches, {
      name: 'refreshInput',
      create: () => this.refreshInput(),
    });
    this.state.actionMode = ActionMode.Locked;
    this.face('attacker');
    this.hurt(combatContent.staggerReaction.healthCosts[0]);
    this.award(combatContent.staggerReaction.scoreAwards[0]);
    this.alignLinkedAnchor(combatContent.staggerReaction.shifts[0]);
    yield this.presentFrame(combatContent.staggerReaction.frames[0]);
    this.nudge(combatContent.staggerReaction.shifts[1]);
    yield this.presentFrame(combatContent.staggerReaction.frames[1]);
    this.nudge(combatContent.staggerReaction.shifts[2]);
    yield this.presentFrame(combatContent.staggerReaction.frames[2]);
    this.nudge(combatContent.staggerReaction.shifts[1]);
    yield this.presentFrame(combatContent.staggerReaction.frames[3]);
    this.nudge(combatContent.staggerReaction.shifts[3]);
    yield this.presentFrame(combatContent.staggerReaction.frames[4]);
    yield this.refresh();
  }

  protected *refreshInput(): ActorSequence {
    yield this.refresh();
  }

  protected *mafiosoApproach(): ActorSequence {
    this.face('linked');
    this.face('reverse');
    yield* this.mafiosoWalk();
    yield* this.mafiosoWalk();
    this.react(
      'interruptible',
      () => this.comparePlayerHorizontalDistanceWithStageThreshold().near,
      { name: 'mafiosoNearAttack', create: () => this.mafiosoNearAttack() },
    );

    for (;;) {
      this.face('linked');
      yield* this.mafiosoWalk();
    }
  }

  protected *mafiosoNearAttack(): ActorSequence {
    const move = MAFIOSO_MOVES.mafiosoNearAttack;

    yield this.presentFrame(move.windUp);

    if (!this.randomAtLeast(move.declineThreshold)) {
      yield this.presentFrame(move.reach);
      yield* this.mafiosoSecondStrike();
      yield this.presentFrame(move.recover);
    }

    yield this.refresh();
  }

  protected *mafiosoPatrol(): ActorSequence {
    const move = MAFIOSO_MOVES.mafiosoPatrol;

    this.face('linked');

    for (;;) {
      yield* this.mafiosoWalk();
      yield* this.mafiosoWalk();

      if (!this.randomAtLeast(move.keepHeadingThreshold)) {
        this.face('reverse');
      }

      if (this.randomAtLeast(move.attackThreshold)) {
        yield this.presentFrame(move.windUp);
        yield* this.mafiosoFirstStrike();
        yield this.presentFrame(move.afterFirstStrike);

        if (!this.randomAtLeast(move.skipSecondStrikeThreshold)) {
          yield* this.mafiosoSecondStrike();
        }
      } else if (!this.repeat(move.patrolLaps)) {
        yield this.refresh();

        return;
      }
    }
  }

  protected *mafiosoMarginApproach(): ActorSequence {
    this.react('interruptible', () => this.comparePlayerHorizontalDistanceWithStageMargin().near, {
      name: 'mafiosoMarginAttack',
      create: () => this.mafiosoMarginAttack(),
    });

    const nearLimit = this.compareEntityXWithWrapDependentLimit().below;

    this.face('linked');

    if (nearLimit) {
      yield* this.mafiosoFastWalk();
    } else {
      yield this.presentFrame(MAFIOSO_MOVES.mafiosoMarginApproach.hold);
    }

    yield this.refresh();
  }

  protected *mafiosoMarginAttack(): ActorSequence {
    const move = MAFIOSO_MOVES.mafiosoMarginAttack;

    this.face('linked');
    yield this.presentFrame(move.raiseBlade);
    yield this.presentFrame(move.closeIn);
    yield* this.mafiosoSecondStrike();
    yield this.presentFrame(move.afterSecondStrike);
    yield* this.mafiosoFirstStrike();
    yield this.presentFrame(move.afterFirstStrike);
    this.face('linked');
    yield* this.mafiosoThirdStrike();

    do {
      yield* this.mafiosoFourthStrike();
    } while (this.repeat(move.fourthStrikeRepeats));

    yield this.refresh();
  }

  protected *mafiosoFastApproach(): ActorSequence {
    this.react(
      'interruptible',
      () => this.comparePlayerHorizontalDistanceWithStageThreshold().near,
      { name: 'mafiosoFastAttack', create: () => this.mafiosoFastAttack() },
    );

    for (;;) {
      this.face('linked');
      yield* this.mafiosoFastWalk();
    }
  }

  protected *mafiosoFastAttack(): ActorSequence {
    const move = MAFIOSO_MOVES.mafiosoFastAttack;

    yield this.presentFrame(move.windUp);
    yield* this.mafiosoSecondStrike();
    yield* this.mafiosoFirstStrike();
    this.face('reverse');
    yield this.presentFrame(move.turnAround);
    yield* this.mafiosoThirdStrike();
    yield* this.mafiosoSecondStrike();
    yield this.presentFrame(move.recover);
    this.face('linked');
    this.face('reverse');

    do {
      yield* this.mafiosoFastWalk();
    } while (this.repeat(move.retreatWalks));

    yield this.refresh();
  }

  protected *mafiosoSlowApproach(): ActorSequence {
    this.react(
      'interruptible',
      () => this.comparePlayerHorizontalDistanceWithStageThreshold().near,
      { name: 'mafiosoSlowAttack', create: () => this.mafiosoSlowAttack() },
    );

    for (;;) {
      yield* this.mafiosoFastWalk();
      this.face('linked');
    }
  }

  protected *mafiosoSlowAttack(): ActorSequence {
    const move = MAFIOSO_MOVES.mafiosoSlowAttack;

    yield this.presentFrame(move.windUp);
    yield* this.mafiosoSecondStrike();
    yield this.presentFrame(move.afterSecondStrike);
    yield* this.mafiosoFirstStrike();
    yield this.presentFrame(move.afterFirstStrike);
    yield* this.mafiosoSecondStrike();

    if (!this.randomAtLeast(move.skipRepeatsThreshold)) {
      do {
        yield* this.mafiosoFourthStrike();
      } while (this.repeat(move.fourthStrikeRepeats));
    }

    this.face('linked');
    this.face('reverse');

    do {
      yield* this.mafiosoFastWalk();
    } while (this.repeat(move.retreatWalks));

    yield this.refresh();
  }

  protected *mafiosoRepeatedApproach(): ActorSequence {
    this.react(
      'interruptible',
      () => this.comparePlayerHorizontalDistanceWithStageThreshold().near,
      { name: 'mafiosoRepeatedAttack', create: () => this.mafiosoRepeatedAttack() },
    );

    for (;;) {
      this.face('linked');
      yield* this.mafiosoFastWalk();
    }
  }

  protected *mafiosoRepeatedAttack(): ActorSequence {
    const move = MAFIOSO_MOVES.mafiosoRepeatedAttack;

    yield this.presentFrame(move.windUp);
    yield* this.mafiosoSecondStrike();
    yield this.presentFrame(move.afterSecondStrike);
    yield* this.mafiosoFirstStrike();
    yield this.presentFrame(move.afterFirstStrike);
    this.face('linked');
    yield* this.mafiosoThirdStrike();

    do {
      yield* this.mafiosoFourthStrike();
    } while (this.repeat(move.fourthStrikeRepeats));

    yield this.refresh();
  }

  protected *briefInterruption(): ActorSequence {
    const move = MAFIOSO_MOVES.briefInterruption;

    this.state.actionMode = ActionMode.Locked;

    if (!this.randomAtLeast(move.skipFlinchThreshold)) {
      this.face('linked');

      for (const frame of move.flinch) {
        yield this.presentFrame(frame);
      }
    }

    yield this.presentFrame(move.recover);
    this.state.actionMode = ActionMode.Interruptible;
    yield this.resume();
  }

  protected *mafiosoFirstStrike(): ActorSequence {
    const move = MAFIOSO_MOVES.mafiosoFirstStrike;

    this.sound(move.strikeCue);
    this.state.actionMode = ActionMode.ForcedOnly;
    yield this.presentFrame(move.windUp);
    this.interact(move.hit);
    yield this.presentFrame(move.swing);

    if (this.spawn(move.blade)) {
      for (const frame of move.followThrough) {
        yield this.presentFrame(frame);
      }
    }

    this.state.actionMode = ActionMode.Interruptible;
  }

  protected *mafiosoSecondStrike(): ActorSequence {
    yield* this.mafiosoThrust(MAFIOSO_MOVES.mafiosoSecondStrike);
  }

  protected *mafiosoThirdStrike(): ActorSequence {
    yield* this.mafiosoThrust(MAFIOSO_MOVES.mafiosoThirdStrike);
  }

  /** The second and third strikes differ only in the blade's impact and the closing pose. */
  protected *mafiosoThrust(
    move: typeof MAFIOSO_MOVES.mafiosoSecondStrike | typeof MAFIOSO_MOVES.mafiosoThirdStrike,
  ): ActorSequence {
    this.sound(move.strikeCue);
    this.state.actionMode = ActionMode.ForcedOnly;
    yield this.presentFrame(move.thrust);

    if (this.spawn(move.blade)) {
      for (const frame of move.followThrough) {
        yield this.presentFrame(frame);
      }
    }

    this.state.actionMode = ActionMode.Interruptible;
  }

  protected *mafiosoFourthStrike(): ActorSequence {
    const move = MAFIOSO_MOVES.mafiosoFourthStrike;

    this.sound(move.strikeCue);
    this.state.actionMode = ActionMode.ForcedOnly;
    this.face('linked');
    yield this.presentFrame(move.windUp);

    if (this.spawn(move.blade)) {
      this.interact(move.hit);

      for (const frame of move.slashOut) {
        yield this.presentFrame(frame);
      }

      this.face('linked');
      this.face('reverse');

      for (const frame of move.turnBack) {
        yield this.presentFrame(frame);
      }

      this.interact(move.hit);

      for (const frame of move.slashBack) {
        yield this.presentFrame(frame);
      }
    }

    this.state.actionMode = ActionMode.Interruptible;
  }

  protected *mafiosoFastWalk(): ActorSequence {
    for (const frame of MAFIOSO_MOVES.mafiosoFastWalk.stride) {
      yield this.presentFrame(frame);
    }
  }
}
