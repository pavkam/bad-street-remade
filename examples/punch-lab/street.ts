import { street, type Street, StreetSignal } from 'badstr/streets/engine/index.js';
import { castEntry, type EntrySide } from 'badstr/units/entry.js';
import { moves, opponents, settings } from './settings.js';
import type { DeclaredUnit } from 'badstr/units/declaration.js';
import type { StreetAttacks } from 'badstr/units/player.js';
import backdrop from './lab.png';

/**
 * One screen, one outstanding request. Keep the script alive at the gate even when the
 * player is alone. Admission and retries happen on normal turns, never in a DOM event.
 */
export function punchLab(update: (message: string) => void): {
  readonly street: Street;
  /** Without a move the direction does nothing, as on the streets that leave it out. */
  bind(direction: keyof typeof settings.attacks, move: keyof typeof moves | undefined): void;
  spawn(name: string, from: EntrySide): void;
  reset(): void;
} {
  if (typeof update !== 'function') {
    throw new TypeError('update must be a function');
  }

  const attacks: { -readonly [Direction in keyof StreetAttacks]: StreetAttacks[Direction] } = {
    up: moves[settings.attacks.up],
    forward: moves[settings.attacks.forward],
    back: moves[settings.attacks.back],
    upForward: moves[settings.attacks.upForward],
  };
  let pending: { name: string; from: EntrySide; opponent: DeclaredUnit } | undefined;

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
                const { name, from, opponent } = pending;

                yield* scene.spawn(opponent, name, { from });
                pending = undefined;
                update(`${name} entered from the ${from}.`);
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

      if (move === undefined && direction === 'upForward') {
        delete attacks.upForward;

        return;
      }

      if (move === undefined || !Object.hasOwn(moves, move)) {
        throw new RangeError('Unknown move');
      }

      attacks[direction] = moves[move];
    },
    spawn(name: string, from: EntrySide): void {
      const opponent = opponents[name];

      if (!opponent || !Object.hasOwn(opponents, name)) {
        throw new RangeError('Unknown opponent');
      }

      castEntry(opponent, from);

      if (pending) {
        update(`${pending.name} is still waiting for room.`);

        return;
      }

      pending = { name, from, opponent };
      update(`${name} queued for the ${from} entrance.`);
    },
    reset(): void {
      pending = undefined;
    },
  };
}
