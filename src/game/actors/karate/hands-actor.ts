import { moves } from './hands-moves.js';
import { type ActionSelection, Interruption, SpawnBehavior } from '../action.js';
import type { ActorSequence } from '../actor.js';
import { EffectActor } from '../effect.js';

/** Owns its behavior methods and mutable action context. */
export class KarateHandsActor extends EffectActor {
  override initialBehavior(mode: SpawnBehavior): ActionSelection {
    switch (mode) {
      case SpawnBehavior.Default:
        return this.select(this.firstLinkedImpact.bind(this), 'spawn:default', {
          interruption: Interruption.ByNothing,
        });
      case SpawnBehavior.SecondaryImpact:
        return this.select(this.secondLinkedImpact.bind(this), 'spawn:SecondaryImpact', {
          interruption: Interruption.ByNothing,
        });
      default:
        throw new Error(`Unsupported initial behavior: ${mode}`);
    }
  }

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
