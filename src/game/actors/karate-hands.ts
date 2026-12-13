import { ANIMATION_CONTENT as karateHandsContent } from '../../data/actor-animations/karate-hands.js';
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
        return this.select(this.secondLinkedImpact.bind(this), 'spawn:SecondaryImpact', {
          allowsLinkedFollowup: false,
        });
      default:
        throw new Error(`Unsupported initial behavior: ${mode}`);
    }
  }

  protected *firstLinkedImpact(): ActorSequence {
    this.state.actionMode = ActionMode.Locked;
    this.react('always', () => !this.compareLinkedEntityCommand().matches, {
      name: 'finishLinkedImpact',
      create: () => this.finishLinkedImpact(),
    });
    yield this.presentFrame(karateHandsContent.firstLinkedImpact.frames[0]);
    this.interact(karateHandsContent.firstLinkedImpact.interactions[0]);
    yield this.presentFrame(karateHandsContent.firstLinkedImpact.frames[1]);
    this.interact(karateHandsContent.firstLinkedImpact.interactions[0]);
    yield this.remove();
  }

  protected *finishLinkedImpact(): ActorSequence {
    yield this.remove();
  }

  protected *secondLinkedImpact(): ActorSequence {
    this.state.actionMode = ActionMode.Locked;
    this.react('always', () => !this.compareLinkedEntityCommand().matches, {
      name: 'finishLinkedImpact',
      create: () => this.finishLinkedImpact(),
    });
    yield this.presentFrame(karateHandsContent.secondLinkedImpact.frames[0]);
    this.interact(karateHandsContent.secondLinkedImpact.interactions[0]);
    yield this.presentFrame(karateHandsContent.secondLinkedImpact.frames[1]);

    if (!this.interact(karateHandsContent.secondLinkedImpact.interactions[0])) {
      yield this.remove();
    } else {
      yield this.remove();
    }
  }
}
