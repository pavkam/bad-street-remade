import { groundRowOf, UnitSize } from '../unit-size.js';
import { hasActed, heldStanding, Interruption } from '../state.js';
import { spritePlacement } from '../geometry.js';
import { SpawnBehavior, type Starts } from '../action.js';
import { baseUnit } from '../unit.js';
import { companion } from '../declaration.js';
import { UNTOUCHABLE } from '../shared/bodies.js';
import { step, type UnitFrame } from '../shared/frames.js';
import type { UnitSequence } from '../unit-script.js';

/** A bubble stays for this many steps of its drift. */
const DRIFT_STEPS = 9;

/** How far right of the player the exclamation appears, in world units. */
const OFFSET_UNITS = 24;

/** The bubble the granny, the bulldog, the old man, the cat lady and the cat's catcher speak with. */
export const speechBubble = companion({
  name: 'speech-bubble',
  attributes: { size: UnitSize.Bubble, timeoutMilliseconds: 2667 },
  poses: {
    BubbleExclamation: {
      picture: 'granny/bubble-exclamation',
      anchor: 48,
      hurt: UNTOUCHABLE,
    },
    BubbleNiceDog: {
      picture: 'bulldog/bubble-nice-dog',
      anchor: 48,
      hurt: UNTOUCHABLE,
    },
    BubbleBrute: {
      picture: 'granny/bubble-brute',
      anchor: 48,
      hurt: UNTOUCHABLE,
    },
    BubbleDamnKids: {
      picture: 'old-man/bubble-damn-kids',
      anchor: 48,
      hurt: UNTOUCHABLE,
    },
    BubbleGoodKitty: {
      picture: 'cat/bubble-good-kitty',
      anchor: 48,
      hurt: UNTOUCHABLE,
    },
    BubbleHereKitty: {
      picture: 'cat-lady/bubble-here-kitty',
      anchor: 48,
      hurt: UNTOUCHABLE,
    },
    // The names the pimp calls. Which one comes up is drawn by lot.
    BubbleCandy: { picture: 'pimp/bubble-candy', anchor: 48, hurt: UNTOUCHABLE },
    BubbleKarma: { picture: 'pimp/bubble-karma', anchor: 48, hurt: UNTOUCHABLE },
    BubbleBambi: { picture: 'pimp/bubble-bambi', anchor: 48, hurt: UNTOUCHABLE },
    BubbleRoxy: { picture: 'pimp/bubble-roxy', anchor: 48, hurt: UNTOUCHABLE },
    // This picture is reached by the biker's pose number.
    BikerCrouched: {
      frames: ['ride-low-suspension-dip'],
      durationMs: 180,
      loop: true,
      anchor: 96,
      hurt: { near: 70, far: 80, floor: 40, ceiling: 110 },
      picture: 'biker/ride-low-over-handlebars',
    },
  },
  reactions: {
    recoveryHidden: 'BikerCrouched',
    recoveryRide: 'BubbleExclamation',
    recoveryCrouched: 'BubbleNiceDog',
  },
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
        [SpawnBehavior.DamnKidsBubble]: () => actor.showWords(poses.BubbleDamnKids),
        [SpawnBehavior.GoodKittyBubble]: () => actor.showWords(poses.BubbleGoodKitty),
        [SpawnBehavior.HereKittyBubble]: () => actor.showWords(poses.BubbleHereKitty),
        [SpawnBehavior.GirlNameBubble]: () => actor.showGirlName(),
        [SpawnBehavior.ExclamationBubble]: {
          play: () => actor.showExclamationBubble(),
          policy: { allowsLinkedFollowup: false },
        },
      };
      const actor = Object.assign(base, {
        starts,

        /** It chooses its words and its place in its first update. Until then there is nothing to read. */
        sprite(): ReturnType<typeof spritePlacement> {
          return hasActed(state) ? spritePlacement(state) : undefined;
        },

        *showNiceDogBubble(): UnitSequence {
          yield* actor.drift(step(poses.BubbleNiceDog, { milliseconds: 111, shift: 1 }));
        },

        *showBruteBubble(): UnitSequence {
          yield* actor.drift(step(poses.BubbleBrute, { shift: 2, stop: true }));
        },

        /** The words of the new cast rise at the pace of Granny's BRUTE!. */
        *showWords(words: Parameters<typeof step>[0]): UnitSequence {
          yield* actor.drift(step(words, { shift: 2, stop: true }));
        },

        /** One of the pimp's girls, by name. */
        *showGirlName(): UnitSequence {
          const names = [poses.BubbleCandy, poses.BubbleKarma, poses.BubbleBambi, poses.BubbleRoxy];
          const name = names[actor.game.randomInteger(names.length)] ?? poses.BubbleCandy;

          yield* actor.showWords(name);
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
            step(poses.BubbleExclamation, { milliseconds: 222, shift: 2, stop: true }),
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
