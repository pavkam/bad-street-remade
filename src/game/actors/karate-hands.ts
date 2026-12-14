import { KARATE_HANDS_MOVES } from '../../data/actor-animations/karate-hands.js';
import { ActionMode } from '../game-rules.js';
import { type ActionSelection, SpawnBehavior } from './action.js';
import type { ActorSequence } from './actor.js';
import { EffectActor } from './effect.js';

/** Owns its behavior methods and mutable action context. */
export class KarateHandsActor extends EffectActor {
  override initialBehavior(mode: SpawnBehavior): ActionSelection {
    switch (mode) {
      case SpawnBehavior.Default:
        return this.select(this.firstLinkedImpact.bind(this), 'spawn:default');
      case SpawnBehavior.SecondaryImpact:
        return this.select(this.secondLinkedImpact.bind(this), 'spawn:SecondaryImpact');
      default:
        throw new Error(`Unsupported initial behavior: ${mode}`);
    }
  }

  protected *firstLinkedImpact(): ActorSequence {
    const move = KARATE_HANDS_MOVES.firstLinkedImpact;

    this.state.actionMode = ActionMode.Locked;
    this.react('always', () => !this.compareLinkedEntityCommand().matches, {
      name: 'finishLinkedImpact',
      create: () => this.finishLinkedImpact(),
    });
    yield this.presentFrame(move.reach);
    this.interact(move.hit);
    yield this.presentFrame(move.extended);
    this.interact(move.hit);
    yield this.remove();
  }

  protected *finishLinkedImpact(): ActorSequence {
    yield this.remove();
  }

  protected *secondLinkedImpact(): ActorSequence {
    const move = KARATE_HANDS_MOVES.secondLinkedImpact;

    this.state.actionMode = ActionMode.Locked;
    this.react('always', () => !this.compareLinkedEntityCommand().matches, {
      name: 'finishLinkedImpact',
      create: () => this.finishLinkedImpact(),
    });
    yield this.presentFrame(move.reach);
    this.interact(move.hit);
    yield this.presentFrame(move.extended);
    // The second blast's hit result no longer matters: the blast ends either way.
    this.interact(move.hit);
    yield this.remove();
  }
}
