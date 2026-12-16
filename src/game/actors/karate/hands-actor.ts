import { moves } from './hands-moves.js';
import { Interruption, SpawnBehavior } from '../action.js';
import type { ActorSequence, Starts } from '../actor.js';
import { EffectActor } from '../effect.js';

/** Owns its behavior methods and mutable action context. */
export class KarateHandsActor extends EffectActor {
  protected override readonly starts: Starts = {
    [SpawnBehavior.Default]: {
      play: () => this.firstLinkedImpact(),
      policy: { interruption: Interruption.ByNothing },
    },
    [SpawnBehavior.SecondaryImpact]: {
      play: () => this.secondLinkedImpact(),
      policy: { interruption: Interruption.ByNothing },
    },
  };

  protected *firstLinkedImpact(): ActorSequence {
    const move = moves.firstLinkedImpact;

    this.react('always', () => !this.linkedCommandMatches(), {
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
    const move = moves.secondLinkedImpact;

    this.react('always', () => !this.linkedCommandMatches(), {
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
