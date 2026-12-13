import { ANIMATION_CONTENT as basketballContent } from '../../data/actor-animations/basketball.js';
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
    this.chooseHeightPhase();
    this.copyLinkedMotion();
    this.state.actionMode = ActionMode.Locked;
    this.react('always', () => this.clearBoundaryModeAndCheckExitBand(), {
      name: 'removeParticle',
      create: () => this.removeParticle(),
    });

    cycle1: for (;;) {
      if (this.compareEntityHeightWithTwenty().below) {
        yield this.remove();

        return;
      }

      this.applyRandomHeightOffsetAndResetMotionPhase();
      yield this.presentFrame(basketballContent.throwBasketball.frames[0]);

      if (!this.interact(basketballContent.throwBasketball.interactions[0])) {
        continue cycle1;
      } else {
        yield this.remove();

        return;
      }
    }
  }
}
