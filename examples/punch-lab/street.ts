import {
  type SpawnOptions,
  street,
  type Street,
  StreetSignal,
} from 'badstr/streets/engine/index.js';
import { castEntry, type EntrySide } from 'badstr/units/entry.js';
import { moves, opponents, settings } from './settings.js';
import type { DeclaredUnit } from 'badstr/units/declaration.js';
import { jumpKick, type StreetAttacks } from 'badstr/units/player.js';
import backdrop from './lab.png';

/**
 * One screen, one outstanding request. Keep the script alive at the gate even when the
 * player is alone. Admission and retries happen on normal turns, never in a DOM event.
 */
export function punchLab(update: (message: string) => void): {
  readonly street: Street;
  bind(direction: keyof typeof settings.attacks, move: keyof typeof moves): void;
  /** He may come in with one of the manners the streets give him, such as a patrol. */
  spawn(name: string, from: EntrySide, manner?: Pick<SpawnOptions, 'behavior'>): void;
  reset(): void;
} {
  if (typeof update !== 'function') {
    throw new TypeError('update must be a function');
  }

  const attacks: { -readonly [Direction in keyof StreetAttacks]: StreetAttacks[Direction] } = {
    up: moves[settings.attacks.up],
    forward: moves[settings.attacks.forward],
    back: moves[settings.attacks.back],
  };
  let pending: { name: string; options: SpawnOptions; opponent: DeclaredUnit } | undefined;

  const arena = street({
    ...settings,
    attacks,
    units: Object.values(opponents),
    panorama: backdrop,
    checkpoints: [
      {
        *play(scene) {
          try {
            for (;;) {
              if (pending) {
                const { name, options, opponent } = pending;

                yield* scene.spawn(opponent, name, options);
                pending = undefined;
                update(`${name} entered from the ${String(options.from)}.`);
              }

              yield StreetSignal.Pause;
            }
          } finally {
            pending = undefined;
          }
        },
      },
    ],
  });

  return {
    street: arena,
    bind(direction, move): void {
      if (!Object.hasOwn(settings.attacks, direction)) {
        throw new RangeError('Unknown attack direction');
      }

      if (!Object.hasOwn(moves, move)) {
        throw new RangeError('Unknown move');
      }

      attacks[direction] = moves[move];

      // Up and forward together is no move of its own. Where Up is the jump kick the streets let him
      // lean into it, and everywhere else the pair does nothing.
      if (attacks.up === jumpKick) {
        attacks.upForward = jumpKick;
      } else {
        delete attacks.upForward;
      }
    },
    spawn(name: string, from: EntrySide, manner = {}): void {
      const opponent = opponents[name];

      if (!opponent || !Object.hasOwn(opponents, name)) {
        throw new RangeError('Unknown opponent');
      }

      castEntry(opponent, from);

      if (pending) {
        update(`${pending.name} is still waiting for room.`);

        return;
      }

      pending = { name, options: { ...manner, from }, opponent };
      update(`${name} queued for the ${from} entrance.`);
    },
    reset(): void {
      pending = undefined;
    },
  };
}
