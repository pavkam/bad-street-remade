import { moves } from './blade-moves.js';
import { type ActionSelection, Interruption, SpawnBehavior } from '../action.js';
import type { ActorSequence, Starts } from '../actor.js';
import { EffectActor } from '../effect.js';

/** Owns its behavior methods and mutable action context. */
export class MafiosoBladeActor extends EffectActor {
  protected override readonly starts: Starts = {
    [SpawnBehavior.Default]: {
      play: () => this.doubleLinkedImpact(),
      policy: { interruption: Interruption.ByNothing },
    },
    [SpawnBehavior.UpperImpact]: {
      play: () => this.upperLinkedImpact(),
      policy: { interruption: Interruption.ByNothing },
    },
    [SpawnBehavior.LowerImpact]: {
      play: () => this.lowerLinkedImpact(),
      policy: { interruption: Interruption.ByNothing, allowsLinkedFollowup: false },
    },
    [SpawnBehavior.CrossingImpact]: {
      play: () => this.crossingLinkedImpact(),
      policy: { interruption: Interruption.ByNothing },
    },
  };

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
