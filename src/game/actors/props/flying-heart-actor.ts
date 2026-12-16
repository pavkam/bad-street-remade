import { GameParameters } from '../../parameters.js';
import { STREET_LINE_ROW } from '../../world/playfield.js';
import { moves } from './heart-moves.js';
import { type ActionSelection, Interruption } from '../action.js';
import type { ActorSequence } from '../actor.js';
import { EffectActor } from '../effect.js';
import type { ScriptSequence } from '../../scripting.js';

/**
 * The heart the scalper offers: it hovers and bobs until the player touches it, which restores the
 * player's health and scores. It is locked from the start, so nothing can hit it, signal it or kill it.
 */
export class FlyingHeartActor extends EffectActor {
  /** A heart is only ever launched to be collected (the scalper's `SpawnBehavior.Collectable`). */
  override initialBehavior(): ActionSelection {
    return this.select(this.collectableApproach.bind(this), 'spawn:Collectable', {
      interruption: Interruption.ByNothing,
    });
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
    const move = moves.collectableApproach;

    this.game.renderer.drawPropWithSingleLines();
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
    return STREET_LINE_ROW - this.state.y < GameParameters.effects.pickupTurnHeight;
  }

  private restorePlayerHealth(): void {
    this.game.entities.player.health = GameParameters.player.maxHealth;
  }
}
