import { BASKET_BALLER_MOVES } from '../../data/actor-animations/basket-baller.js';
import { ActionMode, Facing } from '../game-rules.js';
import { type ActionSelection, ActorSignal, Impact, SpawnBehavior } from './action.js';
import type { ActorSequence } from './actor.js';
import { CombatantActor } from './combatant.js';

/** Owns its behavior methods and mutable action context. */
export class BasketBallerActor extends CombatantActor {
  override initialBehavior(mode: SpawnBehavior): ActionSelection {
    switch (mode) {
      case SpawnBehavior.Default:
        return this.select(this.basketBallerPatrol.bind(this), 'spawn:default');
      default:
        throw new Error(`Unsupported initial behavior: ${mode}`);
    }
  }

  override impactResponse(impact: Impact): ActionSelection {
    switch (impact) {
      case Impact.Linked:
        return this.unsupportedResponse('impact:Linked', {
          facingOnRefresh: Facing.Left,
        });
      default:
        return super.impactResponse(impact);
    }
  }

  override signalResponse(signal: ActorSignal): ActionSelection {
    switch (signal) {
      case ActorSignal.ThrowRelease:
        return this.select(this.basketBallerRetreat.bind(this), 'signal:ThrowRelease');
      default:
        return super.signalResponse(signal);
    }
  }

  protected override timeoutResponse(): ActionSelection {
    return this.select(this.fourFrameExit.bind(this), 'timeout', {
      facingOnRefresh: Facing.Left,
    });
  }

  protected *basketBallerPatrol(): ActorSequence {
    const move = BASKET_BALLER_MOVES.basketBallerPatrol;

    for (;;) {
      if (this.compareEntityXWithWrapDependentLimit().below) {
        do {
          this.face('linked');
          yield* this.basketBallerWalk();
        } while (this.compareEntityXWithWrapDependentLimit().below);

        if (!this.randomAtLeast(move.dribbleAgainThreshold)) {
          this.face('linked');
          yield* this.basketBallerWalk();
          yield* this.basketBallerWalk();
        }
      }

      if (this.compareEntityXWithWrapDependentLimit().below) {
        continue;
      }

      this.face('linked');
      yield this.presentFrame(move.windUp);
      yield this.presentFrame(move.raiseBall);

      if (this.spawn(move.ball)) {
        do {
          yield this.presentFrame(move.throwBall);
        } while (this.repeat(move.extraThrowUpdates));
      }

      this.face('reverse');
      yield* this.basketBallerWalk();
      yield this.refresh();

      return;
    }
  }

  protected *basketBallerWalk(): ActorSequence {
    for (const frame of BASKET_BALLER_MOVES.basketBallerWalk.dribble) {
      yield this.presentFrame(frame);
    }
  }

  protected *basketBallerRetreat(): ActorSequence {
    this.state.actionMode = ActionMode.ForcedOnly;
    this.face('linked');
    this.face('reverse');
    yield* this.basketBallerWalk();
    yield* this.basketBallerWalk();
    yield this.refresh();
  }
}
