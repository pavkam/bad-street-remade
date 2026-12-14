import { MAFIOSO_BLADE_MOVES } from '../../data/actor-animations/mafioso-blade.js';
import { ActionMode } from '../game-rules.js';
import { type ActionSelection, SpawnBehavior } from './action.js';
import type { ActorSequence } from './actor.js';
import { EffectActor } from './effect.js';

/** Owns its behavior methods and mutable action context. */
export class MafiosoBladeActor extends EffectActor {
  override initialBehavior(mode: SpawnBehavior): ActionSelection {
    switch (mode) {
      case SpawnBehavior.Default:
        return this.select(this.doubleLinkedImpact.bind(this), 'spawn:default');
      case SpawnBehavior.UpperImpact:
        return this.select(this.upperLinkedImpact.bind(this), 'spawn:UpperImpact');
      case SpawnBehavior.LowerImpact:
        return this.select(this.lowerLinkedImpact.bind(this), 'spawn:LowerImpact', {
          allowsLinkedFollowup: false,
        });
      case SpawnBehavior.CrossingImpact:
        return this.select(this.crossingLinkedImpact.bind(this), 'spawn:CrossingImpact');
      default:
        throw new Error(`Unsupported initial behavior: ${mode}`);
    }
  }

  protected override deathResponse(): ActionSelection {
    return this.select(this.crossingLinkedImpact.bind(this), 'death');
  }

  /** The blade vanishes as soon as the swing that spawned it is no longer the owner's command. */
  private beginLinkedImpact(): void {
    this.react('always', () => !this.compareLinkedEntityCommand().matches, {
      name: 'finishCrossingImpact',
      create: () => this.finishCrossingImpact(),
    });
    this.state.actionMode = ActionMode.Locked;
  }

  protected *doubleLinkedImpact(): ActorSequence {
    const move = MAFIOSO_BLADE_MOVES.doubleLinkedImpact;

    this.beginLinkedImpact();
    this.interact(move.upperCut);
    yield this.presentFrame(move.upperFirst);
    yield this.presentFrame(move.upperSecond);
    this.interact(move.lowerCut);
    yield this.presentFrame(move.lowerFirst);
    yield this.presentFrame(move.lowerSecond);
    yield this.remove();
  }

  protected *upperLinkedImpact(): ActorSequence {
    const move = MAFIOSO_BLADE_MOVES.upperLinkedImpact;

    this.beginLinkedImpact();
    this.interact(move.cut);
    yield this.presentFrame(move.first);
    yield this.presentFrame(move.second);
    yield this.remove();
  }

  protected *lowerLinkedImpact(): ActorSequence {
    const move = MAFIOSO_BLADE_MOVES.lowerLinkedImpact;

    this.beginLinkedImpact();
    this.interact(move.cut);
    yield this.presentFrame(move.first);
    yield this.presentFrame(move.second);
    yield this.remove();
  }

  protected *crossingLinkedImpact(): ActorSequence {
    const move = MAFIOSO_BLADE_MOVES.crossingLinkedImpact;

    this.beginLinkedImpact();
    this.interact(move.upperCut);
    yield this.presentFrame(move.forwardUpper);
    this.interact(move.lowerCut);
    yield this.presentFrame(move.forwardLower);
    this.nudge(move.jumpBack);
    this.face('reverse');
    this.interact(move.lowerCut);
    yield this.presentFrame(move.returnLower);
    this.interact(move.upperCut);
    yield this.presentFrame(move.returnUpper);
    yield this.remove();
  }

  protected *finishCrossingImpact(): ActorSequence {
    yield this.remove();
  }
}
