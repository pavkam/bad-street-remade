import { moves } from './blade-moves.js';
import { type ActionSelection, Interruption, SpawnBehavior } from '../action.js';
import type { ActorSequence } from '../actor.js';
import { EffectActor } from '../effect.js';

/** Owns its behavior methods and mutable action context. */
export class MafiosoBladeActor extends EffectActor {
  override initialBehavior(mode: SpawnBehavior): ActionSelection {
    switch (mode) {
      case SpawnBehavior.Default:
        return this.select(this.doubleLinkedImpact.bind(this), 'spawn:default', {
          interruption: Interruption.ByNothing,
        });
      case SpawnBehavior.UpperImpact:
        return this.select(this.upperLinkedImpact.bind(this), 'spawn:UpperImpact', {
          interruption: Interruption.ByNothing,
        });
      case SpawnBehavior.LowerImpact:
        return this.select(this.lowerLinkedImpact.bind(this), 'spawn:LowerImpact', {
          interruption: Interruption.ByNothing,
          allowsLinkedFollowup: false,
        });
      case SpawnBehavior.CrossingImpact:
        return this.select(this.crossingLinkedImpact.bind(this), 'spawn:CrossingImpact', {
          interruption: Interruption.ByNothing,
        });
      default:
        throw new Error(`Unsupported initial behavior: ${mode}`);
    }
  }

  override deathResponse(): ActionSelection {
    return this.select(this.crossingLinkedImpact.bind(this), 'death', {
      interruption: Interruption.ByNothing,
    });
  }

  /** The blade vanishes as soon as the swing that spawned it is no longer the owner's command. */
  private beginLinkedImpact(): void {
    this.react('always', () => !this.linkedCommandMatches(), {
      create: () => this.finishCrossingImpact(),
    });
  }

  protected *doubleLinkedImpact(): ActorSequence {
    const move = moves.doubleLinkedImpact;

    this.beginLinkedImpact();
    this.strike(move.upperCut);
    yield this.presentFrame(move.upperFirst);
    yield this.presentFrame(move.upperSecond);
    this.strike(move.lowerCut);
    yield this.presentFrame(move.lowerFirst);
    yield this.presentFrame(move.lowerSecond);
    yield this.remove();
  }

  protected *upperLinkedImpact(): ActorSequence {
    const move = moves.upperLinkedImpact;

    this.beginLinkedImpact();
    this.strike(move.cut);
    yield this.presentFrame(move.first);
    yield this.presentFrame(move.second);
    yield this.remove();
  }

  protected *lowerLinkedImpact(): ActorSequence {
    const move = moves.lowerLinkedImpact;

    this.beginLinkedImpact();
    this.strike(move.cut);
    yield this.presentFrame(move.first);
    yield this.presentFrame(move.second);
    yield this.remove();
  }

  protected *crossingLinkedImpact(): ActorSequence {
    const move = moves.crossingLinkedImpact;

    this.beginLinkedImpact();
    this.strike(move.upperCut);
    yield this.presentFrame(move.forwardUpper);
    this.strike(move.lowerCut);
    yield this.presentFrame(move.forwardLower);
    this.nudge(move.jumpBack);
    this.face('reverse');
    this.strike(move.lowerCut);
    yield this.presentFrame(move.returnLower);
    this.strike(move.upperCut);
    yield this.presentFrame(move.returnUpper);
    yield this.remove();
  }

  protected *finishCrossingImpact(): ActorSequence {
    yield this.remove();
  }
}
