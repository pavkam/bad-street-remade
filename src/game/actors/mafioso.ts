import { ANIMATION_CONTENT as combatContent } from '../../data/actor-animations/combat.js';
import { ANIMATION_CONTENT as mafiosoContent } from '../../data/actor-animations/mafioso.js';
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
        return this.select(this.mafiosoPatrol.bind(this), 'spawn:Patrol', {
          allowsLinkedFollowup: false,
        });
      case SpawnBehavior.FastApproach:
        return this.select(this.mafiosoFastApproach.bind(this), 'spawn:FastApproach', {
          allowsLinkedFollowup: false,
        });
      case SpawnBehavior.MarginApproach:
        return this.select(this.mafiosoMarginApproach.bind(this), 'spawn:MarginApproach', {
          allowsLinkedFollowup: false,
          facingOnRefresh: Facing.Left,
        });
      case SpawnBehavior.SlowApproach:
        return this.select(this.mafiosoSlowApproach.bind(this), 'spawn:SlowApproach', {
          allowsLinkedFollowup: true,
          facingOnRefresh: Facing.Left,
        });
      case SpawnBehavior.RepeatedApproach:
        return this.select(this.mafiosoRepeatedApproach.bind(this), 'spawn:RepeatedApproach', {
          allowsLinkedFollowup: false,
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
          allowsLinkedFollowup: true,
          facingOnRefresh: Facing.Right,
        });
      default:
        return super.signalResponse(signal);
    }
  }

  protected override timeoutResponse(): ActionSelection {
    return this.select(this.mafiosoExit.bind(this), 'timeout', {
      allowsLinkedFollowup: false,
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

    cycle1: for (;;) {
      this.face('linked');
      yield* this.mafiosoWalk();
      continue cycle1;
    }
  }

  protected *mafiosoNearAttack(): ActorSequence {
    yield this.presentFrame(mafiosoContent.mafiosoNearAttack.frames[0]);
    phase1: {
      if (this.randomAtLeast(mafiosoContent.mafiosoNearAttack.randomThresholds[0])) {
        break phase1;
      } else {
        yield this.presentFrame(mafiosoContent.mafiosoNearAttack.frames[1]);
        yield* this.mafiosoSecondStrike();
        yield this.presentFrame(mafiosoContent.mafiosoNearAttack.frames[2]);
        break phase1;
      }
    }

    yield this.refresh();
  }

  protected *mafiosoPatrol(): ActorSequence {
    this.face('linked');

    cycle1: for (;;) {
      yield* this.mafiosoWalk();
      yield* this.mafiosoWalk();
      phase2: {
        if (this.randomAtLeast(mafiosoContent.mafiosoPatrol.randomThresholds[0])) {
          break phase2;
        } else {
          this.face('reverse');
          break phase2;
        }
      }

      if (this.randomAtLeast(mafiosoContent.mafiosoPatrol.randomThresholds[1])) {
        yield this.presentFrame(mafiosoContent.mafiosoPatrol.frames[0]);
        yield* this.mafiosoFirstStrike();
        yield this.presentFrame(mafiosoContent.mafiosoPatrol.frames[1]);

        if (this.randomAtLeast(mafiosoContent.mafiosoPatrol.randomThresholds[2])) {
          continue cycle1;
        } else {
          yield* this.mafiosoSecondStrike();
          continue cycle1;
        }
      } else if (this.repeat(mafiosoContent.mafiosoPatrol.repeatCounts[0])) {
        continue cycle1;
      } else {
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

    if (this.compareEntityXWithWrapDependentLimit().below) {
      this.face('linked');
      yield* this.mafiosoFastWalk();
      yield this.refresh();
    } else {
      this.face('linked');
      yield this.presentFrame(mafiosoContent.mafiosoMarginApproach.frames[0]);
      yield this.refresh();
    }
  }

  protected *mafiosoMarginAttack(): ActorSequence {
    this.face('linked');
    yield this.presentFrame(mafiosoContent.mafiosoMarginAttack.frames[0]);
    yield this.presentFrame(mafiosoContent.mafiosoMarginAttack.frames[1]);
    yield* this.mafiosoSecondStrike();
    yield this.presentFrame(mafiosoContent.mafiosoMarginAttack.frames[2]);
    yield* this.mafiosoFirstStrike();
    yield this.presentFrame(mafiosoContent.mafiosoMarginAttack.frames[3]);
    this.face('linked');
    yield* this.mafiosoThirdStrike();

    cycle1: for (;;) {
      yield* this.mafiosoFourthStrike();

      if (this.repeat(mafiosoContent.mafiosoMarginAttack.repeatCounts[0])) {
        continue cycle1;
      } else {
        yield this.refresh();

        return;
      }
    }
  }

  protected *mafiosoFastApproach(): ActorSequence {
    this.react(
      'interruptible',
      () => this.comparePlayerHorizontalDistanceWithStageThreshold().near,
      { name: 'mafiosoFastAttack', create: () => this.mafiosoFastAttack() },
    );

    cycle1: for (;;) {
      this.face('linked');
      yield* this.mafiosoFastWalk();
      continue cycle1;
    }
  }

  protected *mafiosoFastAttack(): ActorSequence {
    yield this.presentFrame(mafiosoContent.mafiosoFastAttack.frames[0]);
    yield* this.mafiosoSecondStrike();
    yield* this.mafiosoFirstStrike();
    this.face('reverse');
    yield this.presentFrame(mafiosoContent.mafiosoFastAttack.frames[1]);
    yield* this.mafiosoThirdStrike();
    yield* this.mafiosoSecondStrike();
    yield this.presentFrame(mafiosoContent.mafiosoFastAttack.frames[2]);
    this.face('linked');
    this.face('reverse');

    cycle1: for (;;) {
      yield* this.mafiosoFastWalk();

      if (this.repeat(mafiosoContent.mafiosoFastAttack.repeatCounts[0])) {
        continue cycle1;
      } else {
        yield this.refresh();

        return;
      }
    }
  }

  protected *mafiosoSlowApproach(): ActorSequence {
    this.react(
      'interruptible',
      () => this.comparePlayerHorizontalDistanceWithStageThreshold().near,
      { name: 'mafiosoSlowAttack', create: () => this.mafiosoSlowAttack() },
    );

    cycle1: for (;;) {
      yield* this.mafiosoFastWalk();
      this.face('linked');
      continue cycle1;
    }
  }

  protected *mafiosoSlowAttack(): ActorSequence {
    yield this.presentFrame(mafiosoContent.mafiosoSlowAttack.frames[0]);
    yield* this.mafiosoSecondStrike();
    yield this.presentFrame(mafiosoContent.mafiosoSlowAttack.frames[1]);
    yield* this.mafiosoFirstStrike();
    yield this.presentFrame(mafiosoContent.mafiosoSlowAttack.frames[2]);
    yield* this.mafiosoSecondStrike();
    phase1: {
      if (this.randomAtLeast(mafiosoContent.mafiosoSlowAttack.randomThresholds[0])) {
        break phase1;
      } else {
        cycle2: for (;;) {
          yield* this.mafiosoFourthStrike();

          if (this.repeat(mafiosoContent.mafiosoSlowAttack.repeatCounts[0])) {
            continue cycle2;
          } else {
            break phase1;
          }
        }
      }
    }

    this.face('linked');
    this.face('reverse');

    cycle3: for (;;) {
      yield* this.mafiosoFastWalk();

      if (this.repeat(mafiosoContent.mafiosoSlowAttack.repeatCounts[1])) {
        continue cycle3;
      } else {
        yield this.refresh();

        return;
      }
    }
  }

  protected *mafiosoRepeatedApproach(): ActorSequence {
    this.react(
      'interruptible',
      () => this.comparePlayerHorizontalDistanceWithStageThreshold().near,
      { name: 'mafiosoRepeatedAttack', create: () => this.mafiosoRepeatedAttack() },
    );

    cycle1: for (;;) {
      this.face('linked');
      yield* this.mafiosoFastWalk();
      continue cycle1;
    }
  }

  protected *mafiosoRepeatedAttack(): ActorSequence {
    yield this.presentFrame(mafiosoContent.mafiosoRepeatedAttack.frames[0]);
    yield* this.mafiosoSecondStrike();
    yield this.presentFrame(mafiosoContent.mafiosoRepeatedAttack.frames[1]);
    yield* this.mafiosoFirstStrike();
    yield this.presentFrame(mafiosoContent.mafiosoRepeatedAttack.frames[2]);
    this.face('linked');
    yield* this.mafiosoThirdStrike();

    cycle1: for (;;) {
      yield* this.mafiosoFourthStrike();

      if (this.repeat(mafiosoContent.mafiosoRepeatedAttack.repeatCounts[0])) {
        continue cycle1;
      } else {
        yield this.refresh();

        return;
      }
    }
  }

  protected *briefInterruption(): ActorSequence {
    this.state.actionMode = ActionMode.Locked;
    phase1: {
      if (this.randomAtLeast(mafiosoContent.briefInterruption.randomThresholds[0])) {
        break phase1;
      } else {
        this.face('linked');
        yield this.presentFrame(mafiosoContent.briefInterruption.frames[0]);
        yield this.presentFrame(mafiosoContent.briefInterruption.frames[1]);
        break phase1;
      }
    }

    yield this.presentFrame(mafiosoContent.briefInterruption.frames[2]);
    this.state.actionMode = ActionMode.Interruptible;
    yield this.resume();
  }

  protected *mafiosoFirstStrike(): ActorSequence {
    this.sound(mafiosoContent.mafiosoFirstStrike.sounds[0]);
    this.state.actionMode = ActionMode.ForcedOnly;
    yield this.presentFrame(mafiosoContent.mafiosoFirstStrike.frames[0]);
    this.interact(mafiosoContent.mafiosoFirstStrike.interactions[0]);
    yield this.presentFrame(mafiosoContent.mafiosoFirstStrike.frames[1]);
    phase1: {
      if (!this.spawn(mafiosoContent.mafiosoFirstStrike.spawns[0])) {
        break phase1;
      } else {
        yield this.presentFrame(mafiosoContent.mafiosoFirstStrike.frames[2]);
        yield this.presentFrame(mafiosoContent.mafiosoFirstStrike.frames[3]);
        yield this.presentFrame(mafiosoContent.mafiosoFirstStrike.frames[4]);
        break phase1;
      }
    }

    this.state.actionMode = ActionMode.Interruptible;
  }

  protected *mafiosoSecondStrike(): ActorSequence {
    this.sound(mafiosoContent.mafiosoSecondStrike.sounds[0]);
    this.state.actionMode = ActionMode.ForcedOnly;
    yield this.presentFrame(mafiosoContent.mafiosoSecondStrike.frames[0]);
    phase1: {
      if (!this.spawn(mafiosoContent.mafiosoSecondStrike.spawns[0])) {
        break phase1;
      } else {
        yield this.presentFrame(mafiosoContent.mafiosoSecondStrike.frames[1]);
        yield this.presentFrame(mafiosoContent.mafiosoSecondStrike.frames[2]);
        break phase1;
      }
    }

    this.state.actionMode = ActionMode.Interruptible;
  }

  protected *mafiosoThirdStrike(): ActorSequence {
    this.sound(mafiosoContent.mafiosoThirdStrike.sounds[0]);
    this.state.actionMode = ActionMode.ForcedOnly;
    yield this.presentFrame(mafiosoContent.mafiosoThirdStrike.frames[0]);
    phase1: {
      if (!this.spawn(mafiosoContent.mafiosoThirdStrike.spawns[0])) {
        break phase1;
      } else {
        yield this.presentFrame(mafiosoContent.mafiosoThirdStrike.frames[1]);
        yield this.presentFrame(mafiosoContent.mafiosoThirdStrike.frames[2]);
        break phase1;
      }
    }

    this.state.actionMode = ActionMode.Interruptible;
  }

  protected *mafiosoFourthStrike(): ActorSequence {
    this.sound(mafiosoContent.mafiosoFourthStrike.sounds[0]);
    this.state.actionMode = ActionMode.ForcedOnly;
    this.face('linked');
    yield this.presentFrame(mafiosoContent.mafiosoFourthStrike.frames[0]);
    phase1: {
      if (!this.spawn(mafiosoContent.mafiosoFourthStrike.spawns[0])) {
        break phase1;
      } else {
        this.interact(mafiosoContent.mafiosoFourthStrike.interactions[0]);
        yield this.presentFrame(mafiosoContent.mafiosoFourthStrike.frames[1]);
        yield this.presentFrame(mafiosoContent.mafiosoFourthStrike.frames[2]);
        yield this.presentFrame(mafiosoContent.mafiosoFourthStrike.frames[3]);
        this.face('linked');
        this.face('reverse');
        yield this.presentFrame(mafiosoContent.mafiosoFourthStrike.frames[4]);
        yield this.presentFrame(mafiosoContent.mafiosoFourthStrike.frames[5]);
        this.interact(mafiosoContent.mafiosoFourthStrike.interactions[0]);
        yield this.presentFrame(mafiosoContent.mafiosoFourthStrike.frames[6]);
        yield this.presentFrame(mafiosoContent.mafiosoFourthStrike.frames[7]);
        break phase1;
      }
    }

    this.state.actionMode = ActionMode.Interruptible;
  }

  protected *mafiosoFastWalk(): ActorSequence {
    yield this.presentFrame(mafiosoContent.mafiosoFastWalk.frames[0]);
    yield this.presentFrame(mafiosoContent.mafiosoFastWalk.frames[1]);
    yield this.presentFrame(mafiosoContent.mafiosoFastWalk.frames[2]);
  }
}
