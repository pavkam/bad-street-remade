import { ANIMATION_CONTENT as mafiosoBladeContent } from '../../data/actor-animations/mafioso-blade.js';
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
        return this.select(this.upperLinkedImpact.bind(this), 'spawn:UpperImpact', {
          allowsLinkedFollowup: false,
        });
      case SpawnBehavior.LowerImpact:
        return this.select(this.lowerLinkedImpact.bind(this), 'spawn:LowerImpact', {
          allowsLinkedFollowup: false,
        });
      case SpawnBehavior.CrossingImpact:
        return this.select(this.crossingLinkedImpact.bind(this), 'spawn:CrossingImpact', {
          allowsLinkedFollowup: false,
        });
      default:
        throw new Error(`Unsupported initial behavior: ${mode}`);
    }
  }

  protected override deathResponse(): ActionSelection {
    return this.select(this.crossingLinkedImpact.bind(this), 'death', {
      allowsLinkedFollowup: false,
    });
  }

  protected *doubleLinkedImpact(): ActorSequence {
    this.react('always', () => !this.compareLinkedEntityCommand().matches, {
      name: 'finishCrossingImpact',
      create: () => this.finishCrossingImpact(),
    });
    this.state.actionMode = ActionMode.Locked;
    this.interact(mafiosoBladeContent.doubleLinkedImpact.interactions[0]);
    yield this.presentFrame(mafiosoBladeContent.doubleLinkedImpact.frames[0]);
    yield this.presentFrame(mafiosoBladeContent.doubleLinkedImpact.frames[1]);
    this.interact(mafiosoBladeContent.doubleLinkedImpact.interactions[1]);
    yield this.presentFrame(mafiosoBladeContent.doubleLinkedImpact.frames[2]);
    yield this.presentFrame(mafiosoBladeContent.doubleLinkedImpact.frames[3]);
    yield this.remove();
  }

  protected *upperLinkedImpact(): ActorSequence {
    this.react('always', () => !this.compareLinkedEntityCommand().matches, {
      name: 'finishCrossingImpact',
      create: () => this.finishCrossingImpact(),
    });
    this.state.actionMode = ActionMode.Locked;
    this.interact(mafiosoBladeContent.upperLinkedImpact.interactions[0]);
    yield this.presentFrame(mafiosoBladeContent.upperLinkedImpact.frames[0]);
    yield this.presentFrame(mafiosoBladeContent.upperLinkedImpact.frames[1]);
    yield this.remove();
  }

  protected *lowerLinkedImpact(): ActorSequence {
    this.react('always', () => !this.compareLinkedEntityCommand().matches, {
      name: 'finishCrossingImpact',
      create: () => this.finishCrossingImpact(),
    });
    this.state.actionMode = ActionMode.Locked;
    this.interact(mafiosoBladeContent.lowerLinkedImpact.interactions[0]);
    yield this.presentFrame(mafiosoBladeContent.lowerLinkedImpact.frames[0]);
    yield this.presentFrame(mafiosoBladeContent.lowerLinkedImpact.frames[1]);
    yield this.remove();
  }

  protected *crossingLinkedImpact(): ActorSequence {
    this.react('always', () => !this.compareLinkedEntityCommand().matches, {
      name: 'finishCrossingImpact',
      create: () => this.finishCrossingImpact(),
    });
    this.state.actionMode = ActionMode.Locked;
    this.interact(mafiosoBladeContent.crossingLinkedImpact.interactions[0]);
    yield this.presentFrame(mafiosoBladeContent.crossingLinkedImpact.frames[0]);
    this.interact(mafiosoBladeContent.crossingLinkedImpact.interactions[1]);
    yield this.presentFrame(mafiosoBladeContent.crossingLinkedImpact.frames[1]);
    this.nudge(mafiosoBladeContent.crossingLinkedImpact.shifts[0]);
    this.face('reverse');
    this.interact(mafiosoBladeContent.crossingLinkedImpact.interactions[1]);
    yield this.presentFrame(mafiosoBladeContent.crossingLinkedImpact.frames[2]);
    this.interact(mafiosoBladeContent.crossingLinkedImpact.interactions[0]);
    yield this.presentFrame(mafiosoBladeContent.crossingLinkedImpact.frames[3]);
    yield this.remove();
  }

  protected *finishCrossingImpact(): ActorSequence {
    yield this.remove();
  }
}
