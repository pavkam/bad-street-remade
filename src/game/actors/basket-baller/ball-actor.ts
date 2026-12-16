import { moves } from './ball-moves.js';
import { Interruption, SpawnBehavior } from '../action.js';
import type { ActorSequence, Starts } from '../actor.js';
import { EffectActor } from '../effect.js';

/** Owns its behavior methods and mutable action context. */
export class BasketballActor extends EffectActor {
  protected override readonly starts: Starts = {
    [SpawnBehavior.Default]: {
      play: () => this.throwBasketball(),
      policy: { interruption: Interruption.ByNothing },
    },
  };

  protected *throwBasketball(): ActorSequence {
    const move = moves.throwBasketball;

    this.chooseRandomHeightPhase();
    this.copyLinkedMovementFacing();
    this.leaveAtScreenEdge(() => this.removeParticle());

    // The ball keeps flying until it drops below the floor line or hits something.
    do {
      if (this.isAboveHighRowLimit()) {
        break;
      }

      this.applyRandomHeightOffsetAndResetMotionPhase();
      yield this.presentFrame(move.flight);
    } while (!this.strike(move.hit));

    yield this.remove();
  }
}
