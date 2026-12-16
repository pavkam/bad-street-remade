import { moves } from './moves.js';
import { type ActionSelection, Impact, Interruption, SpawnBehavior } from '../action.js';
import type { ActorSequence } from '../actor.js';
import { EffectActor } from '../effect.js';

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

  override impactResponse(impact: Impact): ActionSelection | undefined {
    switch (impact) {
      case Impact.Light:
        return this.select(this.impact.bind(this), 'impact:Light', {
          interruption: Interruption.ByNothing,
        });
      default:
        return super.impactResponse(impact);
    }
  }

  protected *impact(): ActorSequence {
    const move = moves.impact;

    this.sound(move.impactCue);
    this.leaveAtScreenEdge(() => this.finishMotorcyclistImpact());
    yield this.presentFrame(move.flungFirst);
    yield this.presentFrame(move.flungSecond);
    yield this.presentFrame(move.flungThird);
    yield this.presentFrame(move.flungFourth);

    for (;;) {
      yield this.presentFrame(move.skidding);
    }
  }

  protected *finishMotorcyclistImpact(): ActorSequence {
    const move = moves.finishImpact;

    this.loseStamina(move.healthCost);
    this.sound(move.finishCue);
    yield this.presentFrame(move.crash);
    this.award(move.scoreAward);
    yield this.remove();
  }
}
