import { ANIMATION_CONTENT as speechBubbleContent } from '../../data/actor-animations/speech-bubble.js';
import { requiredAt } from '../encoding.js';
import { ActionMode } from '../game-rules.js';
import { type ActionSelection, SpawnBehavior } from './action.js';
import type { ActorSequence } from './actor.js';
import { EffectActor } from './effect.js';
import { ACTOR_RULES } from './rule-values.js';

const SPEECH_BUBBLE_DRIFT_STEPS = 9;

/** Owns its behavior methods and mutable action context. */
export class SpeechBubbleActor extends EffectActor {
  override initialBehavior(mode: SpawnBehavior): ActionSelection {
    switch (mode) {
      case SpawnBehavior.Default:
        return this.select(this.showBruteBubble.bind(this), 'spawn:default');
      case SpawnBehavior.NiceDogBubble:
        return this.select(this.showNiceDogBubble.bind(this), 'spawn:NiceDogBubble', {
          allowsLinkedFollowup: false,
        });
      case SpawnBehavior.ExclamationBubble:
        return this.select(this.showExclamationBubble.bind(this), 'spawn:ExclamationBubble', {
          allowsLinkedFollowup: false,
        });
      default:
        throw new Error(`Unsupported initial behavior: ${mode}`);
    }
  }

  protected override deathResponse(): ActionSelection {
    return this.select(this.beginFixedRecovery.bind(this), 'death', {
      allowsLinkedFollowup: false,
    });
  }

  protected *showNiceDogBubble(): ActorSequence {
    this.setEntityHeightToOneHundredFortyThree();

    for (let frame = 0; frame < SPEECH_BUBBLE_DRIFT_STEPS; frame++) {
      this.state.actionMode = ActionMode.Locked;
      yield this.presentFrame(speechBubbleContent.showNiceDogBubble.frames[0]);
    }

    yield this.remove();
  }

  protected *showBruteBubble(): ActorSequence {
    this.setEntityHeightToOneHundredFortyThree();

    for (let frame = 0; frame < SPEECH_BUBBLE_DRIFT_STEPS; frame++) {
      this.state.actionMode = ActionMode.Locked;
      yield this.presentFrame(speechBubbleContent.showBruteBubble.frames[0]);
    }

    yield this.remove();
  }

  protected *showExclamationBubble(): ActorSequence {
    this.setEntityHeightToOneHundredFortyThree();
    this.placeEntityTwentyFourXUnitsAfterPlayer();
    this.state.actionMode = ActionMode.Locked;
    yield this.presentFrame(speechBubbleContent.showExclamationBubble.frames[0]);
    yield this.remove();
  }

  setEntityHeightToOneHundredFortyThree(): void {
    this.state.y = ACTOR_RULES.effectStartHeight;
  }

  placeEntityTwentyFourXUnitsAfterPlayer(): number {
    const player = requiredAt(this.game.entities.items, this.game.entities.playerEntitySlot);

    this.state.x = player.x + ACTOR_RULES.playerEffectOffset;

    return this.state.x;
  }
}
