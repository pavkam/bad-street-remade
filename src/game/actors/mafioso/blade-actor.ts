import { moves } from './blade-moves.js';
import { SpawnBehavior } from '../action.js';
import type { ActorSequence, Starts } from '../actor.js';
import { EffectActor } from '../effect.js';
import { Interruption } from '../../playfield/slots.js';

/** Owns its behavior methods and mutable action context. */
export class MafiosoBladeActor extends EffectActor {
  protected override readonly starts: Starts = {
    [SpawnBehavior.Default]: () => this.doubleLinkedImpact(),
    [SpawnBehavior.UpperImpact]: () => this.upperLinkedImpact(),
    [SpawnBehavior.LowerImpact]: {
      play: () => this.lowerLinkedImpact(),
      policy: { allowsLinkedFollowup: false },
    },
    [SpawnBehavior.CrossingImpact]: () => this.crossingLinkedImpact(),
  };

  protected override *whenDead(): ActorSequence {
    yield* this.crossingLinkedImpact();
  }

  /** The blade vanishes as soon as the swing that spawned it is no longer the owner's command. */
  private beginLinkedImpact(): void {
    this.react('always', () => !this.partnerCommandMatches(), {
      create: () => this.finishCrossingImpact(),
    });
  }

  protected *doubleLinkedImpact(): ActorSequence {
    this.setInterruption(Interruption.ByNothing);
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
    this.setInterruption(Interruption.ByNothing);
    const move = moves.upperLinkedImpact;

    this.beginLinkedImpact();
    this.strike(move.cut);
    yield this.presentFrame(move.first);
    yield this.presentFrame(move.second);
    yield this.remove();
  }

  protected *lowerLinkedImpact(): ActorSequence {
    this.setInterruption(Interruption.ByNothing);
    const move = moves.lowerLinkedImpact;

    this.beginLinkedImpact();
    this.strike(move.cut);
    yield this.presentFrame(move.first);
    yield this.presentFrame(move.second);
    yield this.remove();
  }

  protected *crossingLinkedImpact(): ActorSequence {
    this.setInterruption(Interruption.ByNothing);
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
