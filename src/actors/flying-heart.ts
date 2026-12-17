import { GameParameters } from '../parameters.js';
import { ActorSize } from '../playfield/actor-size.js';
import { STREET_ROW } from '../playfield/landmarks.js';
import { Interruption } from '../playfield/slots.js';
import { SoundCueId } from '../audio/sound-cues.js';
import type { ScriptSequence } from '../scripting.js';
import { type ActionSelection, Impact } from './action.js';
import type { ActorSequence } from './actor.js';
import { EffectActor } from './effect.js';
import { enemy } from './enemy.js';
import { ENTER_AT_OWNER } from './entry.js';
import { hit, InteractionId } from './interactions.js';
import { ActorKind } from './kinds.js';
import { step } from './shared/frames.js';
import { poseSheet } from './shared/pose-sheet.js';

const sheet = poseSheet('flying-heart', {
  Winged: {
    anchor: 24,
    hurt: { near: 18, far: 32, floor: 28, ceiling: 80 },
    bottomInset: 20,
    height: 14,
  },
  Heart: {
    anchor: 24,
    hurt: { near: 18, far: 34, floor: 28, ceiling: 78 },
    bottomInset: 22,
    height: 10,
  },
  // The heart's blast draws nothing.
  Burst: {
    anchor: 24,
    hurt: { near: 6, far: 42, floor: 6, ceiling: 36 },
    picture: null,
  },
});

const { poses } = sheet;

const HOVERS = 7;
const BOBS = 8;
/** The points for the heart, besides the health. */
const PICKUP_SCORE = 1000;
/** The height above the street row below which a heart that nobody took rises again. */
const PICKUP_TURN_HEIGHT = 157;

/**
 * The heart the scalper offers: it hovers and bobs until the player touches it, which restores the
 * player's health and scores. It is locked from the start, so nothing can hit it, signal it or kill it.
 */
class FlyingHeartActor extends EffectActor {
  /** A heart is only ever launched to be collected (the scalper's `SpawnBehavior.Collectable`). */
  override initialBehavior(): ActionSelection {
    return this.select(this.collectableApproach.bind(this), 'spawn:Collectable');
  }

  protected *collectableApproach(): ActorSequence {
    this.setInterruption(Interruption.ByNothing);
    this.state.doubledLines = false;
    this.leaveAtScreenEdge(() => this.removeParticle());

    for (;;) {
      yield this.presentFrame(step(poses.Winged, { hold: 2, shift: -1 }));

      if (!this.touchesPlayer()) {
        if (this.carriedCountLeft(HOVERS)) {
          continue;
        }

        const collected = yield* this.bobUntilCollected();

        if (!collected) {
          if (this.isPastPickupTurnHeight()) {
            continue;
          }

          yield this.remove();

          return;
        }
      }

      this.restorePlayerHealth();
      this.award(PICKUP_SCORE);
      this.sound(SoundCueId.ExtraLife);
      yield this.remove();

      return;
    }
  }

  /** It bobs up and down until the player touches it (true) or the bobbing runs out. */
  private *bobUntilCollected(): ScriptSequence<void, boolean> {
    let collected: boolean;

    do {
      yield this.presentFrame(step(poses.Winged, { shift: 2, speed: 1.5 }));
      collected = this.touchesPlayer();

      if (!collected) {
        yield this.presentFrame(step(poses.Heart, { shift: 3 }));
        collected = this.touchesPlayer();
      }
    } while (!collected && this.carriedCountLeft(BOBS));

    return collected;
  }

  private touchesPlayer(): boolean {
    return this.strike({ definition: InteractionId.Pickup, contactAhead: null });
  }

  /** Whether the actor has dropped below the height at which a thrown pickup turns. */
  private isPastPickupTurnHeight(): boolean {
    return STREET_ROW - this.state.y < PICKUP_TURN_HEIGHT;
  }

  private restorePlayerHealth(): void {
    this.game.slots.player.health = GameParameters.player.maxHealth;
  }
}

/** The heart the scalper drops. */
export const flyingHeart = enemy({
  name: ActorKind.FlyingHeart,
  size: ActorSize.Prop,
  poses: sheet,
  enters: { start: { health: 3, entry: ENTER_AT_OWNER } },
  hits: {
    [InteractionId.Pickup]: hit(Impact.Airborne, { height: 20, near: 0, far: 32 }),
  },
  actor: () => FlyingHeartActor,
});
