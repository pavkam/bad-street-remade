import { BASKETBALL_MOVES } from '../../data/actor-animations/basketball.js';
import { ActionMode } from '../game-rules.js';
import { type ActionSelection, SpawnBehavior } from './action.js';
import type { ActorSequence } from './actor.js';
import { EffectActor } from './effect.js';

/** Owns its behavior methods and mutable action context. */
export class BasketballActor extends EffectActor {
  override initialBehavior(mode: SpawnBehavior): ActionSelection {
    switch (mode) {
      case SpawnBehavior.Default:
        return this.select(this.throwBasketball.bind(this), 'spawn:default');
      default:
        throw new Error(`Unsupported initial behavior: ${mode}`);
    }
  }

  protected *throwBasketball(): ActorSequence {
    const move = BASKETBALL_MOVES.throwBasketball;

    this.chooseRandomHeightPhase();
    this.copyLinkedMovementFacing();
    this.state.actionMode = ActionMode.Locked;
    this.react('always', () => this.clearBoundaryModeAndCheckExitBand(), {
      name: 'removeParticle',
      create: () => this.removeParticle(),
    });

    // The ball keeps flying until it drops below the floor line or hits something.
    do {
      if (this.compareEntityHeightWithTwenty().below) {
        break;
      }

      this.applyRandomHeightOffsetAndResetMotionPhase();
      yield this.presentFrame(move.flight);
    } while (!this.interact(move.hit));

    yield this.remove();
  }
}
