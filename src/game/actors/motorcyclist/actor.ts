import { moves } from './moves.js';
import { type ActionSelection, Impact, SpawnBehavior } from '../action.js';
import type { ActorSequence, Starts } from '../actor.js';
import { EffectActor } from '../effect.js';
import { Interruption } from '../../playfield/slots.js';

/** Owns its behavior methods and mutable action context. */
export class MotorcyclistActor extends EffectActor {
  protected override readonly starts: Starts = {
    [SpawnBehavior.Default]: () => this.beginFixedRecovery(),
  };

  override impactResponse(impact: Impact): ActionSelection | undefined {
    switch (impact) {
      case Impact.Light:
        return this.select(this.impact.bind(this), 'impact:Light');
      default:
        return super.impactResponse(impact);
    }
  }

  protected *impact(): ActorSequence {
    this.setInterruption(Interruption.ByNothing);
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
