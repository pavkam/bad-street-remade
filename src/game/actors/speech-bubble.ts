import { SPEECH_BUBBLE_MOVES } from '../../data/actor-animations/speech-bubble.js';
import { ActionMode } from '../game-rules.js';
import { type ActionSelection, SpawnBehavior } from './action.js';
import type { ActorSequence } from './actor.js';
import { EffectActor } from './effect.js';

/** The row a speech bubble is drawn at. */
const BUBBLE_START_HEIGHT = 143;
/** How far right of the player (in world units) a speech bubble appears. */
const BUBBLE_OFFSET_FROM_PLAYER = 24;

const SPEECH_BUBBLE_DRIFT_STEPS = 9;

/** Owns its behavior methods and mutable action context. */
export class SpeechBubbleActor extends EffectActor {
  override initialBehavior(mode: SpawnBehavior): ActionSelection {
    switch (mode) {
      case SpawnBehavior.Default:
        return this.select(this.showBruteBubble.bind(this), 'spawn:default');
      case SpawnBehavior.NiceDogBubble:
        return this.select(this.showNiceDogBubble.bind(this), 'spawn:NiceDogBubble');
      case SpawnBehavior.ExclamationBubble:
        return this.select(this.showExclamationBubble.bind(this), 'spawn:ExclamationBubble', {
          allowsLinkedFollowup: false,
        });
      default:
        throw new Error(`Unsupported initial behavior: ${mode}`);
    }
  }

  protected override deathResponse(): ActionSelection {
    return this.select(this.beginFixedRecovery.bind(this), 'death');
  }

  protected *showNiceDogBubble(): ActorSequence {
    this.placeAtBubbleHeight();

    for (let frame = 0; frame < SPEECH_BUBBLE_DRIFT_STEPS; frame++) {
      this.state.actionMode = ActionMode.Locked;
      yield this.presentFrame(SPEECH_BUBBLE_MOVES.showNiceDogBubble.drift);
    }

    yield this.remove();
  }

  protected *showBruteBubble(): ActorSequence {
    this.placeAtBubbleHeight();

    for (let frame = 0; frame < SPEECH_BUBBLE_DRIFT_STEPS; frame++) {
      this.state.actionMode = ActionMode.Locked;
      yield this.presentFrame(SPEECH_BUBBLE_MOVES.showBruteBubble.drift);
    }

    yield this.remove();
  }

  protected *showExclamationBubble(): ActorSequence {
    this.placeAtBubbleHeight();
    this.placeBesidePlayer();
    this.state.actionMode = ActionMode.Locked;
    yield this.presentFrame(SPEECH_BUBBLE_MOVES.showExclamationBubble.pop);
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
