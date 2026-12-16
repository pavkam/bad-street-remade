import { moves } from './hands-moves.js';
import { SpawnBehavior } from '../action.js';
import type { ActorSequence, Starts } from '../actor.js';
import { EffectActor } from '../effect.js';
import { Interruption } from '../../playfield/slots.js';

/** Owns its behavior methods and mutable action context. */
export class KarateHandsActor extends EffectActor {
  protected override readonly starts: Starts = {
    [SpawnBehavior.Default]: () => this.firstLinkedImpact(),
    [SpawnBehavior.SecondaryImpact]: () => this.secondLinkedImpact(),
  };

  protected *firstLinkedImpact(): ActorSequence {
    this.setInterruption(Interruption.ByNothing);
    const move = moves.firstLinkedImpact;

    this.react('always', () => !this.partnerCommandMatches(), {
      create: () => this.finishLinkedImpact(),
    });
    yield this.presentFrame(move.reach);
    this.strike(move.hit);
    yield this.presentFrame(move.extended);
    this.strike(move.hit);
    yield this.remove();
  }

  protected *finishLinkedImpact(): ActorSequence {
    yield this.remove();
  }

  protected *secondLinkedImpact(): ActorSequence {
    this.setInterruption(Interruption.ByNothing);
    const move = moves.secondLinkedImpact;

    this.react('always', () => !this.partnerCommandMatches(), {
      create: () => this.finishLinkedImpact(),
    });
    yield this.presentFrame(move.reach);
    this.strike(move.hit);
    yield this.presentFrame(move.extended);
    // The second blast's hit result no longer matters: the blast ends either way.
    this.strike(move.hit);
    yield this.remove();
  }
}
