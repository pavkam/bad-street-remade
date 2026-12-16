import { GameParameters } from '../../parameters.js';
import { moves } from './speech-bubble-moves.js';
import { type ActionSelection, Interruption, SpawnBehavior } from '../action.js';
import type { ActorSequence } from '../actor.js';
import { EffectActor } from '../effect.js';

/** The row a speech bubble is drawn at. */
const BUBBLE_START_HEIGHT = 143;
/** How far right of the player (in world units) a speech bubble appears. */
const BUBBLE_OFFSET_FROM_PLAYER = 24;

/** Owns its behavior methods and mutable action context. */
export class SpeechBubbleActor extends EffectActor {
  override initialBehavior(mode: SpawnBehavior): ActionSelection {
    switch (mode) {
      case SpawnBehavior.Default:
        return this.select(this.showBruteBubble.bind(this), 'spawn:default', {
          interruption: Interruption.ByNothing,
        });
      case SpawnBehavior.NiceDogBubble:
        return this.select(this.showNiceDogBubble.bind(this), 'spawn:NiceDogBubble', {
          interruption: Interruption.ByNothing,
        });
      case SpawnBehavior.ExclamationBubble:
        return this.select(this.showExclamationBubble.bind(this), 'spawn:ExclamationBubble', {
          interruption: Interruption.ByNothing,
          allowsLinkedFollowup: false,
        });
      default:
        throw new Error(`Unsupported initial behavior: ${mode}`);
    }
  }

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

  placeAtBubbleHeight(): void {
    this.state.y = BUBBLE_START_HEIGHT;
  }

  placeBesidePlayer(): number {
    const player = this.game.entities.player;

    this.state.x = player.x + BUBBLE_OFFSET_FROM_PLAYER;

    return this.state.x;
  }
}
