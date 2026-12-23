import { ok, validateObject } from '../../utils.js';
import { groundRowOf, UnitSize } from '../unit-size.js';
import { hasActed, heldStanding, Interruption } from '../state.js';
import { spritePlacement } from '../geometry.js';
import { type ActionPolicy, SpawnBehavior, type Starts } from '../action.js';
import { baseUnit, type Unit } from '../unit.js';
import { companion, type DeclaredUnit } from '../declaration.js';
import { UNTOUCHABLE } from '../shared/bodies.js';
import { step } from '../shared/frames.js';
import type { UnitSequence } from '../unit-script.js';

/** How a bubble hangs over the street, where it is not like the others. */
interface BubbleOptions {
  /** One step of its rise. */
  readonly rise?: Parameters<typeof step>[1];
  /** It is gone after this many steps. */
  readonly steps?: number;
  /** Puts it somewhere else than over its speaker, before it is first seen. */
  readonly place?: (bubble: Unit) => void;
  readonly policy?: ActionPolicy;
}

/**
 * What a unit says in words drawn for it: the bubble appears over the street, rises a little and is
 * gone. A speaker declares its own beside its moves, lists it in `companions` and launches it.
 * `words` names a pose for each picture; with several, one is drawn by lot. Nothing lowers a
 * bubble's health, so it has no death of its own.
 */
export function speechBubble(
  name: string,
  words: Readonly<Record<string, string>>,
  { rise = { shift: 2, stop: true }, steps = 9, place, policy = {} }: BubbleOptions = {},
): DeclaredUnit {
  validateObject(words, 'words');

  if (Object.keys(words).length === 0) {
    throw new RangeError('A speech bubble needs words');
  }

  return companion({
    name,
    attributes: { size: UnitSize.Bubble, timeoutMilliseconds: 2667 },
    poses: Object.fromEntries(
      Object.entries(words).map(([pose, picture]) => [
        pose,
        { picture, anchor: 48, hurt: UNTOUCHABLE },
      ]),
    ),
    unit:
      ({ poses }) =>
      (game, state) => {
        const base = baseUnit(game, state);
        const starts: Starts = {
          [SpawnBehavior.Default]: { play: () => actor.say(), policy },
        };
        const actor = Object.assign(base, {
          starts,

          /** It chooses its words and its place in its first update. Until then there is nothing to read. */
          sprite(): ReturnType<typeof spritePlacement> {
            return hasActed(state) ? spritePlacement(state) : undefined;
          },

          *say(): UnitSequence {
            const sayings = Object.values(poses);
            const saying = sayings[sayings.length > 1 ? game.randomInteger(sayings.length) : 0];

            ok(saying, 'A bubble has words');
            actor.setInterruption(Interruption.ByNothing);
            actor.state.y = groundRowOf(heldStanding(actor.state));
            place?.(actor);

            for (let count = 0; count < steps; count++) {
              yield actor.presentFrame(step(saying, rise));
            }

            yield actor.remove();
          },
        });

        return actor;
      },
  });
}
