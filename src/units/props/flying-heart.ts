import { UnitSize } from '../unit-size.js';
import { STREET_ROW } from '../../streets/landmarks.js';
import { Interruption } from '../state.js';
import { extraLife } from '../../sounds/index.js';
import { SoundPriority } from '../sound-priority.js';
import type { ActionSelection } from '../action.js';
import { Impact } from '../impact.js';
import { Unit } from '../unit.js';
import { unit } from '../declaration.js';
import { ENTER_AT_OWNER } from '../../streets/entry.js';
import { hit } from '../../combat/index.js';
import { UnitKind } from '../kinds.js';
import { step } from '../shared/frames.js';
import { poseSheet } from '../shared/pose-sheet.js';
import type { UnitSequence } from '../unit-script.js';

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
class FlyingHeart extends Unit {
  static readonly hits = {
    /** The player collects it: nothing happens to him but that he has touched it. */
    touch: hit(Impact.Airborne, { height: 20, near: 0, far: 32 }),
  };

  /** A heart is only ever launched to be collected (the scalper's `SpawnBehavior.Collectable`). */
  override initialBehavior(): ActionSelection {
    return this.select(this.collectableApproach.bind(this), 'spawn:Collectable');
  }

  protected *collectableApproach(): UnitSequence {
    this.setInterruption(Interruption.ByNothing);
    this.state.doubledLines = false;
    this.leaveAtScreenEdge();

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
      this.sound(extraLife, SoundPriority.award, 'the player catches the heart');
      yield this.remove();

      return;
    }
  }

  /** It bobs up and down until the player touches it (true) or the bobbing runs out. */
  private *bobUntilCollected(): UnitSequence<boolean> {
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
    return this.strike(FlyingHeart.hits.touch);
  }

  /** Whether the unit has dropped below the height at which a thrown pickup turns. */
  private isPastPickupTurnHeight(): boolean {
    return STREET_ROW - this.state.y < PICKUP_TURN_HEIGHT;
  }

  private restorePlayerHealth(): void {
    this.game.slots.player.health = this.game.rules.player.maxHealth;
  }
}

/** The heart the scalper drops. */
export const flyingHeart = unit({
  name: UnitKind.FlyingHeart,
  attributes: { size: UnitSize.Prop },
  poses: sheet,
  enters: { start: { entry: ENTER_AT_OWNER } },
  unit: () => FlyingHeart,
});
