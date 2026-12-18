// The records keep a set of held buttons as the low five bits of a byte; the game keeps a Set of their names.
// The tests and pins speak in the byte (0 to 31): up 1, down 2, left 4, right 8, attack 16.

import { NO_KEYS } from '../../dist/testing/no-keys.js';

export const ControlButton = {
  Up: 1,
  Down: 2,
  Left: 4,
  Right: 8,
  Attack: 16,
  Horizontal: 12,
  Direction: 15,
  All: 31,
};

const BITS = new Map([
  ['up', ControlButton.Up],
  ['down', ControlButton.Down],
  ['left', ControlButton.Left],
  ['right', ControlButton.Right],
  ['attack', ControlButton.Attack],
]);

/** The set a byte holds. */
export function buttonsOf(mask) {
  return new Set([...BITS.keys()].filter((name) => (mask & BITS.get(name)) !== 0));
}

/** The byte a set is stored as. */
export function maskOf(buttons) {
  return [...buttons].reduce((mask, name) => mask | BITS.get(name), 0);
}

/** What each game was last told to find held: a byte, or a function that gives one. */
const held = new WeakMap();

/** From now on the game finds these buttons held whenever it looks: the byte, or what `read()` gives then. */
export function holdButtons(game, read) {
  if (!held.has(game)) {
    game.keyboard = Object.assign(Object.create(game.keyboard ?? NO_KEYS), {
      heldButtons() {
        const now = held.get(game);

        return buttonsOf(typeof now === 'function' ? now() : now);
      },
    });
  }

  held.set(game, read);
}

/** The byte behind an order of the player, whose name is that of the buttons that gave it (player-orders.ts). */
export function maskOfOrder(name) {
  return name === 'none' ? 0 : maskOf(name.split('+'));
}

/** An action identity as the pins recorded it: an order of the player was the byte of the buttons held. */
export function recordedIdentity(identity) {
  return identity?.kind === 'order'
    ? { kind: 'input', buttons: maskOfOrder(identity.name) }
    : identity;
}

/**
 * A value with every set of buttons and every order in it (inside arrays and plain objects) replaced by its
 * byte, as the pins recorded them. A value holding none is returned as it is, so objects the trace compares by identity
 * (a pose, a frame, an artwork variant) stay the same objects.
 */
export function buttonsAsBytes(value, seen = new Set()) {
  if (value instanceof Set) {
    return maskOf(value);
  }

  if (value?.kind === 'order') {
    return recordedIdentity(value);
  }

  const plain =
    value !== null &&
    typeof value === 'object' &&
    (Array.isArray(value) || Object.getPrototypeOf(value) === Object.prototype);

  if (!plain || seen.has(value)) {
    return value;
  }

  seen.add(value);

  const entries = Object.entries(value).map(([key, inner]) => [key, buttonsAsBytes(inner, seen)]);

  if (entries.every(([key, inner]) => inner === value[key])) {
    return value;
  }

  return Array.isArray(value) ? entries.map(([, inner]) => inner) : Object.fromEntries(entries);
}
