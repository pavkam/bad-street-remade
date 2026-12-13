import { ANIMATION_CONTENT as fattyContent } from '../../data/actor-animations/fatty.js';
import { ActionMode, Facing } from '../game-rules.js';
import { type ActionSelection, ActorSignal, SpawnBehavior } from './action.js';
import type { ActorSequence } from './actor.js';
import { CombatantActor } from './combatant.js';

/** Owns its behavior methods and mutable action context. */
export class FattyActor extends CombatantActor {
  override initialBehavior(mode: SpawnBehavior): ActionSelection {
    switch (mode) {
      case SpawnBehavior.Default:
        return this.select(this.fattyApproach.bind(this), 'spawn:default');
      default:
        throw new Error(`Unsupported initial behavior: ${mode}`);
    }
  }

  override signalResponse(signal: ActorSignal): ActionSelection {
    switch (signal) {
      case ActorSignal.ThrowRelease:
        return this.select(this.fattyRetreat.bind(this), 'signal:ThrowRelease', {
          allowsLinkedFollowup: false,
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

  protected *fattyApproach(): ActorSequence {
    this.face('linked');
    this.react(
      'interruptible',
      () => this.comparePlayerHorizontalDistanceWithStageThreshold().near,
      { name: 'fattyStrike', create: () => this.fattyStrike() },
    );

    cycle1: for (;;) {
      yield* this.fattyWalk();
      continue cycle1;
    }
  }

  protected *fattyStrike(): ActorSequence {
    yield this.presentFrame(fattyContent.fattyStrike.frames[0]);
    this.state.actionMode = ActionMode.ForcedOnly;

    cycle1: for (;;) {
      yield this.presentFrame(fattyContent.fattyStrike.frames[1]);
      this.interact(fattyContent.fattyStrike.interactions[0]);

      if (this.repeat(fattyContent.fattyStrike.repeatCounts[0])) {
        continue cycle1;
      } else {
        this.state.actionMode = ActionMode.Interruptible;
        this.face('linked');
        this.face('reverse');
        yield* this.fattyWalk();
        yield* this.fattyWalk();
        yield this.refresh();

        return;
      }
    }
  }

  protected *fattyWalk(): ActorSequence {
    yield this.presentFrame(fattyContent.fattyWalk.frames[0]);
    yield this.presentFrame(fattyContent.fattyWalk.frames[1]);
    yield this.presentFrame(fattyContent.fattyWalk.frames[2]);
    yield this.presentFrame(fattyContent.fattyWalk.frames[3]);
  }

  protected *fattyRetreat(): ActorSequence {
    this.state.actionMode = ActionMode.ForcedOnly;
    this.face('linked');
    this.face('reverse');
    yield* this.fattyWalk();
    this.state.actionMode = ActionMode.Interruptible;
    yield this.refresh();
  }
}
