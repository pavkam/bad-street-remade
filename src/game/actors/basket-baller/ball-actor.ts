import { moves } from './ball-moves.js';
import { SpawnBehavior } from '../action.js';
import type { ActorSequence, Starts } from '../actor.js';
import { EffectActor } from '../effect.js';
import { Interruption } from '../../playfield/slots.js';

/** Owns its behavior methods and mutable action context. */
export class BasketballActor extends EffectActor {
  protected override readonly starts: Starts = {
    [SpawnBehavior.Default]: () => this.throwBasketball(),
  };

  protected *throwBasketball(): ActorSequence {
    this.setInterruption(Interruption.ByNothing);
    const move = moves.throwBasketball;

    const phase = this.chooseRandomHeightPhase();

    this.copyPartnerMovementFacing();
    this.leaveAtScreenEdge(() => this.removeParticle());

    // The ball keeps flying until it drops below the floor row or hits something.
    do {
      if (this.isAboveHighRowLimit()) {
        break;
      }

      this.applyRandomHeightOffsetAndResetMotionPhase(phase);
      yield this.presentFrame(move.flight);
    } while (!this.strike(move.hit));

    yield this.remove();
  }
}
