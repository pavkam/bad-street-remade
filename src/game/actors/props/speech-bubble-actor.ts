import { STREET_ROW } from '../../entities/playfield.js';
import { moves } from './speech-bubble-moves.js';
import { SpawnBehavior } from '../action.js';
import type { ActorSequence, Starts } from '../actor.js';
import { EffectActor } from '../effect.js';
import { Interruption } from '../../entities/pool.js';

/** A bubble stays for this many steps of its drift. */
const DRIFT_STEPS = 9;
/** How far above the street row a bubble appears. */
const START_HEIGHT = 84;
/** How far right of the player the exclamation appears, in world units. */
const OFFSET_UNITS = 24;

/** Owns its behavior methods and mutable action context. */
export class SpeechBubbleActor extends EffectActor {
  protected override readonly starts: Starts = {
    [SpawnBehavior.Default]: () => this.showBruteBubble(),
    [SpawnBehavior.NiceDogBubble]: () => this.showNiceDogBubble(),
    [SpawnBehavior.ExclamationBubble]: {
      play: () => this.showExclamationBubble(),
      policy: { allowsLinkedFollowup: false },
    },
  };

  protected override *whenDead(): ActorSequence {
    yield* this.beginFixedRecovery();
  }

  protected *showNiceDogBubble(): ActorSequence {
    this.setInterruption(Interruption.ByNothing);
    this.placeAtBubbleHeight();

    for (let frame = 0; frame < DRIFT_STEPS; frame++) {
      yield this.presentFrame(moves.showNiceDogBubble.drift);
    }

    yield this.remove();
  }

  protected *showBruteBubble(): ActorSequence {
    this.setInterruption(Interruption.ByNothing);
    this.placeAtBubbleHeight();

    for (let frame = 0; frame < DRIFT_STEPS; frame++) {
      yield this.presentFrame(moves.showBruteBubble.drift);
    }

    yield this.remove();
  }

  protected *showExclamationBubble(): ActorSequence {
    this.setInterruption(Interruption.ByNothing);
    this.placeAtBubbleHeight();
    this.placeBesidePlayer();
    yield this.presentFrame(moves.showExclamationBubble.pop);
    yield this.remove();
  }

  private placeAtBubbleHeight(): void {
    this.state.y = STREET_ROW - START_HEIGHT;
  }

  private placeBesidePlayer(): number {
    const player = this.game.entities.player;

    this.state.x = player.x + OFFSET_UNITS;

    return this.state.x;
  }
}
