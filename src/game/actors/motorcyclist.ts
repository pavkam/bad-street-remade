import { ANIMATION_CONTENT as motorcyclistContent } from '../../data/actor-animations/motorcyclist.js';
import { ActionMode } from '../game-rules.js';
import { type ActionSelection, Impact, SpawnBehavior } from './action.js';
import type { ActorSequence } from './actor.js';
import { EffectActor } from './effect.js';

/** Owns its behavior methods and mutable action context. */
export class MotorcyclistActor extends EffectActor {
  override initialBehavior(mode: SpawnBehavior): ActionSelection {
    switch (mode) {
      case SpawnBehavior.Default:
        return this.select(this.beginFixedRecovery.bind(this), 'spawn:default');
      default:
        throw new Error(`Unsupported initial behavior: ${mode}`);
    }
  }

  override impactResponse(impact: Impact): ActionSelection {
    switch (impact) {
      case Impact.Light:
        return this.select(this.motorcyclistImpact.bind(this), 'impact:Light');
      default:
        return super.impactResponse(impact);
    }
  }

  protected *motorcyclistImpact(): ActorSequence {
    this.state.actionMode = ActionMode.Locked;
    this.sound(motorcyclistContent.motorcyclistImpact.sounds[0]);
    this.react('always', () => this.clearBoundaryModeAndCheckExitBand(), {
      name: 'finishMotorcyclistImpact',
      create: () => this.finishMotorcyclistImpact(),
    });
    yield this.presentFrame(motorcyclistContent.motorcyclistImpact.frames[0]);
    yield this.presentFrame(motorcyclistContent.motorcyclistImpact.frames[1]);
    yield this.presentFrame(motorcyclistContent.motorcyclistImpact.frames[2]);
    yield this.presentFrame(motorcyclistContent.motorcyclistImpact.frames[3]);

    cycle1: for (;;) {
      yield this.presentFrame(motorcyclistContent.motorcyclistImpact.frames[4]);
      continue cycle1;
    }
  }

  protected *finishMotorcyclistImpact(): ActorSequence {
    this.hurt(motorcyclistContent.finishMotorcyclistImpact.healthCosts[0]);
    this.sound(motorcyclistContent.finishMotorcyclistImpact.sounds[0]);
    yield this.presentFrame(motorcyclistContent.finishMotorcyclistImpact.frames[0]);
    this.award(motorcyclistContent.finishMotorcyclistImpact.scoreAwards[0]);
    yield this.remove();
  }
}
