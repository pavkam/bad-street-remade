import { groundRowOf, UnitSize } from '../unit-size.js';
import { heldStanding, Interruption } from '../state.js';
import { SpawnBehavior, type Starts } from '../action.js';
import { baseUnit } from '../unit.js';
import { unit } from '../declaration.js';
import { ENTER_AT_OWNER } from '../entry.js';
import { UnitKind } from '../kinds.js';
import { UNTOUCHABLE } from '../shared/bodies.js';
import { step, type UnitFrame } from '../shared/frames.js';
import type { UnitSequence } from '../unit-script.js';

/** A bubble stays for this many steps of its drift. */
const DRIFT_STEPS = 9;

/** How far right of the player the exclamation appears, in world units. */
const OFFSET_UNITS = 24;

/** The bubble the granny and the bulldog speak with. */
export const speechBubble = unit({
  name: UnitKind.SpeechBubble,
  attributes: { size: UnitSize.Bubble, timeoutMilliseconds: 2667 },
  poses: {
    Exclamation: { anchor: 48, hurt: UNTOUCHABLE },
    NiceDog: { anchor: 48, hurt: UNTOUCHABLE },
    Brute: { anchor: 48, hurt: UNTOUCHABLE },
    // This picture is reached by the motorcyclist's pose number.
    RiderCrouched: {
      anchor: 96,
      hurt: { near: 70, far: 80, floor: 40, ceiling: 110 },
      picture: 'motorcyclist/ride-crouched',
    },
  },
  reactions: {
    recoveryHidden: 'RiderCrouched',
    recoveryRide: 'Exclamation',
    recoveryCrouched: 'NiceDog',
  },
  enters: { start: { entry: ENTER_AT_OWNER } },
  /**
   * What a unit says: the bubble appears over the street, rises a little and is gone. Nothing lowers
   * its health, so it has no death of its own.
   */
  unit:
    ({ poses }) =>
    (game, state) => {
      const base = baseUnit(game, state);

      const starts: Starts = {
        [SpawnBehavior.Default]: () => actor.showBruteBubble(),
        [SpawnBehavior.NiceDogBubble]: () => actor.showNiceDogBubble(),
        [SpawnBehavior.ExclamationBubble]: {
          play: () => actor.showExclamationBubble(),
          policy: { allowsLinkedFollowup: false },
        },
      };
      const actor = Object.assign(base, {
        starts,

        *showNiceDogBubble(): UnitSequence {
          yield* actor.drift(step(poses.NiceDog, { milliseconds: 111, shift: 1 }));
        },

        *showBruteBubble(): UnitSequence {
          yield* actor.drift(step(poses.Brute, { shift: 2, stop: true }));
        },

        *drift(rise: UnitFrame): UnitSequence {
          actor.setInterruption(Interruption.ByNothing);
          actor.placeAtBubbleHeight();

          for (let frame = 0; frame < DRIFT_STEPS; frame++) {
            yield actor.presentFrame(rise);
          }

          yield actor.remove();
        },

        *showExclamationBubble(): UnitSequence {
          actor.setInterruption(Interruption.ByNothing);
          actor.placeAtBubbleHeight();
          actor.placeBesidePlayer();
          yield actor.presentFrame(
            step(poses.Exclamation, { milliseconds: 222, shift: 2, stop: true }),
          );
          yield actor.remove();
        },

        placeAtBubbleHeight(): void {
          actor.state.y = groundRowOf(heldStanding(actor.state));
        },

        placeBesidePlayer(): void {
          actor.state.x = actor.game.play.player.x + OFFSET_UNITS;
        },
      });

      return actor;
    },
});
