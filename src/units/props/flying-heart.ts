import { UnitSize } from '../unit-size.js';
import { STREET_ROW } from '../../geometry.js';
import { Interruption } from '../state.js';
import { extraLife } from '../../sounds/index.js';
import { SoundPriority } from '../sound-priority.js';
import type { ActionSelection } from '../action.js';
import { Impact } from '../impact.js';
import { baseUnit } from '../unit.js';
import { companion } from '../declaration.js';
import { hit } from '../hit.js';
import { step } from '../shared/frames.js';
import type { UnitSequence } from '../unit-script.js';

const HOVERS = 7;

const BOBS = 8;

/** The points for the heart, besides the health. */
const PICKUP_SCORE = 1000;

/** The height above the street row below which a heart that nobody took rises again. */
const PICKUP_TURN_HEIGHT = 157;

/** The heart Shorty drops. */
export const flyingHeart = companion({
  name: 'flying-heart',
  attributes: { size: UnitSize.Prop },
  // The heart shows at half height, so its pictures are tall. The insets keep it about where the
  // shorter pictures had it, its tip still moving two units between the wing positions.
  poses: {
    HeartWingsUp: {
      frames: ['heart-wings-falling'],
      picture: 'shorty/heart-wings-up',
      anchor: 24,
      hurt: { near: 18, far: 32, floor: 28, ceiling: 80 },
      bottomInset: 16,
      height: 22,
    },
    HeartWingsDown: {
      frames: ['heart-wings-rising'],
      picture: 'shorty/heart-wings-down',
      anchor: 24,
      hurt: { near: 18, far: 34, floor: 28, ceiling: 78 },
      bottomInset: 18,
      height: 15,
    },
    // The heart's blast draws nothing.
    HeartCollected: {
      anchor: 24,
      hurt: { near: 6, far: 42, floor: 6, ceiling: 36 },
      picture: null,
    },
  },
  /**
   * The heart Shorty offers: it hovers and bobs until the player touches it, which restores the
   * player's health and scores. It is locked from the start, so nothing can hit it, signal it or kill it.
   */
  hits: {
    /** The player collects it: nothing happens to him but that he has touched it. */
    touch: hit(Impact.Airborne, { height: 20, near: 0, far: 32 }),
  },
  unit:
    ({ poses, hits }) =>
    (game, state) => {
      const base = baseUnit(game, state);
      const actor = Object.assign(base, {
        /** A heart is only ever launched to be collected (Shorty's `SpawnBehavior.Collectable`). */
        initialBehavior(): ActionSelection {
          return actor.select(() => actor.collectableApproach(), 'spawn:Collectable');
        },

        *collectableApproach(): UnitSequence {
          actor.setInterruption(Interruption.ByNothing);
          actor.state.doubledLines = false;
          actor.leaveAtScreenEdge();

          for (;;) {
            yield actor.presentFrame(step(poses.HeartWingsUp, { milliseconds: 111, shift: -1 }));

            if (!actor.touchesPlayer()) {
              if (actor.carriedCountLeft(HOVERS)) {
                continue;
              }

              const collected = yield* actor.bobUntilCollected();

              if (!collected) {
                if (actor.isPastPickupTurnHeight()) {
                  continue;
                }

                yield actor.remove();

                return;
              }
            }

            actor.restorePlayerHealth();
            actor.award(PICKUP_SCORE);
            actor.sound(extraLife, SoundPriority.award, 'the player catches the heart');
            yield actor.remove();

            return;
          }
        },

        /** It bobs up and down until the player touches it (true) or the bobbing runs out. */
        *bobUntilCollected(): UnitSequence<boolean> {
          let collected: boolean;

          do {
            yield actor.presentFrame(step(poses.HeartWingsUp, { shift: 2, unitsPerSecond: 27 }));
            collected = actor.touchesPlayer();

            if (!collected) {
              yield actor.presentFrame(step(poses.HeartWingsDown, { shift: 3 }));
              collected = actor.touchesPlayer();
            }
          } while (!collected && actor.carriedCountLeft(BOBS));

          return collected;
        },

        touchesPlayer(): boolean {
          return actor.strike(hits.touch);
        },

        /** Whether the unit has dropped below the height at which a thrown pickup turns. */
        isPastPickupTurnHeight(): boolean {
          return STREET_ROW - actor.state.y < PICKUP_TURN_HEIGHT;
        },

        restorePlayerHealth(): void {
          actor.game.play.player.health = actor.game.rules.player.maxHealth;
        },
      });

      return actor;
    },
});
