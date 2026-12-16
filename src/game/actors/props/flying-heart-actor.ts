import { GameParameters } from '../../parameters.js';
import { STREET_ROW } from '../../entities/playfield.js';
import type { ActionSelection } from '../action.js';
import type { ActorSequence } from '../actor.js';
import { EffectActor } from '../effect.js';
import type { ScriptSequence } from '../../scripting.js';
import { InteractionId } from '../interactions.js';
import { SoundCueId } from '../../audio/sound-cues.js';
import { step } from '../shared/frames.js';
import { Interruption } from '../../entities/pool.js';

/** A heart's own sheet has two drawings that its hover and bob alternate between. */
const HeartImage = { First: 'thrownFirst', Second: 'thrownSecond' } as const;

/** The height above the street row below which a heart that nobody took rises again. */
const PICKUP_TURN_HEIGHT = 157;

/** The moves of a heart: it hovers, bobs and waits for the player to touch it. */
export const moves = {
  collectableApproach: {
    hover: step(HeartImage.First, { hold: 2, shift: -1 }),
    hovers: 7,
    bobUp: step(HeartImage.First, { shift: 2, speed: 1.5 }),
    bobDown: step(HeartImage.Second, { shift: 3 }),
    bobs: 8,
    pickup: { definition: InteractionId.Pickup, contactAhead: null },
    scoreAward: 1000,
    pickupCue: SoundCueId.ExtraLife,
  },
} as const;

/**
 * The heart the scalper offers: it hovers and bobs until the player touches it, which restores the
 * player's health and scores. It is locked from the start, so nothing can hit it, signal it or kill it.
 */
export class FlyingHeartActor extends EffectActor {
  /** A heart is only ever launched to be collected (the scalper's `SpawnBehavior.Collectable`). */
  override initialBehavior(): ActionSelection {
    return this.select(this.collectableApproach.bind(this), 'spawn:Collectable');
  }

  /** The pickup bobs up and down until the player touches it (true) or the bobbing runs out. */
  private *bobUntilCollected(
    move: typeof moves.collectableApproach,
  ): ScriptSequence<void, boolean> {
    let collected: boolean;

    do {
      yield this.presentFrame(move.bobUp);
      collected = this.strike(move.pickup);

      if (!collected) {
        yield this.presentFrame(move.bobDown);
        collected = this.strike(move.pickup);
      }
    } while (!collected && this.carriedCountLeft(move.bobs));

    return collected;
  }

  protected *collectableApproach(): ActorSequence {
    this.setInterruption(Interruption.ByNothing);
    const move = moves.collectableApproach;

    this.state.doubledLines = false;
    this.leaveAtScreenEdge(() => this.removeParticle());

    for (;;) {
      yield this.presentFrame(move.hover);

      if (!this.strike(move.pickup)) {
        if (this.carriedCountLeft(move.hovers)) {
          continue;
        }

        const collected = yield* this.bobUntilCollected(move);

        if (!collected) {
          if (this.isPastPickupTurnHeight()) {
            continue;
          }

          yield this.remove();

          return;
        }
      }

      this.restorePlayerHealth();
      this.award(move.scoreAward);
      this.sound(move.pickupCue);
      yield this.remove();

      return;
    }
  }

  /** Whether the actor has dropped below the height at which a thrown pickup turns. */
  private isPastPickupTurnHeight(): boolean {
    return STREET_ROW - this.state.y < PICKUP_TURN_HEIGHT;
  }

  private restorePlayerHealth(): void {
    this.game.entities.player.health = GameParameters.player.maxHealth;
  }
}
