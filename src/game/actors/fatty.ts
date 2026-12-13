import { FATTY_MOVES } from '../../data/actor-animations/fatty.js';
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
        return this.select(this.fattyRetreat.bind(this), 'signal:ThrowRelease');
      default:
        return super.signalResponse(signal);
    }
  }

  protected override timeoutResponse(): ActionSelection {
    return this.select(this.mafiosoExit.bind(this), 'timeout', {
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

    for (;;) {
      yield* this.fattyWalk();
    }
  }

  protected *fattyStrike(): ActorSequence {
    const move = FATTY_MOVES.fattyStrike;

    yield this.presentFrame(move.charge);
    this.state.actionMode = ActionMode.ForcedOnly;

    do {
      yield this.presentFrame(move.bump);
      this.interact(move.hit);
    } while (this.repeat(move.extraBumps));

    this.state.actionMode = ActionMode.Interruptible;
    this.face('linked');
    this.face('reverse');
    yield* this.fattyWalk();
    yield* this.fattyWalk();
    yield this.refresh();
  }

  protected *fattyWalk(): ActorSequence {
    for (const frame of FATTY_MOVES.fattyWalk.stride) {
      yield this.presentFrame(frame);
    }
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
