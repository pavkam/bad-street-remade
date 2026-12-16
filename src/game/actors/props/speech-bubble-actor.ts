import { GameParameters } from '../../parameters.js';
import { STREET_LINE_ROW } from '../../world/playfield.js';
import { moves } from './speech-bubble-moves.js';
import { type ActionSelection, Interruption, SpawnBehavior } from '../action.js';
import type { ActorSequence, Starts } from '../actor.js';
import { EffectActor } from '../effect.js';

/** Owns its behavior methods and mutable action context. */
export class SpeechBubbleActor extends EffectActor {
  protected override readonly starts: Starts = {
    [SpawnBehavior.Default]: {
      play: () => this.showBruteBubble(),
      policy: { interruption: Interruption.ByNothing },
    },
    [SpawnBehavior.NiceDogBubble]: {
      play: () => this.showNiceDogBubble(),
      policy: { interruption: Interruption.ByNothing },
    },
    [SpawnBehavior.ExclamationBubble]: {
      play: () => this.showExclamationBubble(),
      policy: { interruption: Interruption.ByNothing, allowsLinkedFollowup: false },
    },
  };

  override deathResponse(): ActionSelection {
    return this.select(this.beginFixedRecovery.bind(this), 'death');
  }

  protected *showNiceDogBubble(): ActorSequence {
    this.placeAtBubbleHeight();

    for (let frame = 0; frame < GameParameters.effects.speechBubbleDriftSteps; frame++) {
      yield this.presentFrame(moves.showNiceDogBubble.drift);
    }

    yield this.remove();
  }

  protected *showBruteBubble(): ActorSequence {
    this.placeAtBubbleHeight();

    for (let frame = 0; frame < GameParameters.effects.speechBubbleDriftSteps; frame++) {
      yield this.presentFrame(moves.showBruteBubble.drift);
    }

    yield this.remove();
  }

  protected *showExclamationBubble(): ActorSequence {
    this.placeAtBubbleHeight();
    this.placeBesidePlayer();
    yield this.presentFrame(moves.showExclamationBubble.pop);
    yield this.remove();
  }

  private placeAtBubbleHeight(): void {
    this.state.y = STREET_LINE_ROW - GameParameters.effects.speechBubbleStartHeight;
  }

  private placeBesidePlayer(): number {
    const player = this.game.entities.player;

    this.state.x = player.x + GameParameters.effects.speechBubbleOffsetUnits;

    return this.state.x;
  }
}
