import { MOTORCYCLIST_MOVES } from '../../data/actor-animations/motorcyclist.js';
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
    const move = MOTORCYCLIST_MOVES.motorcyclistImpact;

    this.state.actionMode = ActionMode.Locked;
    this.sound(move.impactCue);
    this.react('always', () => this.clearBoundaryModeAndCheckExitBand(), {
      name: 'finishMotorcyclistImpact',
      create: () => this.finishMotorcyclistImpact(),
    });
    yield this.presentFrame(move.flungFirst);
    yield this.presentFrame(move.flungSecond);
    yield this.presentFrame(move.flungThird);
    yield this.presentFrame(move.flungFourth);

    for (;;) {
      yield this.presentFrame(move.skidding);
    }
  }

  protected *finishMotorcyclistImpact(): ActorSequence {
    const move = MOTORCYCLIST_MOVES.finishMotorcyclistImpact;

    this.hurt(move.healthCost);
    this.sound(move.finishCue);
    yield this.presentFrame(move.crash);
    this.award(move.scoreAward);
    yield this.remove();
  }
}
