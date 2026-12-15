import { standardExit } from '../combat/locomotion.js';
import { moves } from './moves.js';
import { ActionMode, type ActionSelection, ActorSignal, SpawnBehavior } from '../action.js';
import { Facing } from '../../entities/motion-rules.js';
import type { ActorSequence } from '../actor.js';
import { CombatantActor } from '../combatant.js';

/** Owns its behavior methods and mutable action context. */
export class FattyActor extends CombatantActor {
  override initialBehavior(mode: SpawnBehavior): ActionSelection {
    switch (mode) {
      case SpawnBehavior.Default:
        return this.select(this.approach.bind(this), 'spawn:default');
      default:
        throw new Error(`Unsupported initial behavior: ${mode}`);
    }
  }

  override signalResponse(signal: ActorSignal): ActionSelection {
    switch (signal) {
      case ActorSignal.ThrowRelease:
        return this.select(this.retreat.bind(this), 'signal:ThrowRelease');
      default:
        return super.signalResponse(signal);
    }
  }

  protected override timeoutResponse(): ActionSelection {
    return this.select(() => standardExit(this), 'timeout', {
      facingOnRefresh: Facing.Left,
    });
  }

  protected *approach(): ActorSequence {
    this.face('linked');
    this.react('interruptible', () => this.isPlayerWithinStageReach(), {
      create: () => this.strike(),
    });

    for (;;) {
      yield* this.walk();
    }
  }

  protected *strike(): ActorSequence {
    const move = moves.strike;

    yield this.presentFrame(move.charge);
    this.state.actionMode = ActionMode.ForcedOnly;

    do {
      yield this.presentFrame(move.bump);
      this.interact(move.hit);
    } while (this.repeat(move.extraBumps));

    this.state.actionMode = ActionMode.Interruptible;
    this.face('linked');
    this.face('reverse');
    yield* this.walk();
    yield* this.walk();
    yield this.refresh();
  }

  protected *walk(): ActorSequence {
    yield* this.presentFrames(moves.walk.stride);
  }

  protected *retreat(): ActorSequence {
    this.state.actionMode = ActionMode.ForcedOnly;
    this.face('linked');
    this.face('reverse');
    yield* this.walk();
    this.state.actionMode = ActionMode.Interruptible;
    yield this.refresh();
  }
}
