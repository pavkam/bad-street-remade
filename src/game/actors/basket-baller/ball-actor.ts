import { moves } from './ball-moves.js';
import { type ActionSelection, Interruption, SpawnBehavior } from '../action.js';
import type { ActorSequence } from '../actor.js';
import { EffectActor } from '../effect.js';

/** Owns its behavior methods and mutable action context. */
export class BasketballActor extends EffectActor {
  override initialBehavior(mode: SpawnBehavior): ActionSelection {
    switch (mode) {
      case SpawnBehavior.Default:
        return this.select(this.throwBasketball.bind(this), 'spawn:default', {
          interruption: Interruption.ByNothing,
        });
      default:
        throw new Error(`Unsupported initial behavior: ${mode}`);
    }
  }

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
