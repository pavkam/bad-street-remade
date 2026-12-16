// The original kept a set of held buttons as the low five bits of a byte; the game keeps a ButtonSet.
// The tests and pins speak in the byte (0 to 31): up 1, down 2, left 4, right 8, attack 16.
import { ButtonSet } from '../../dist/game/input/control-button.js';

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

/** The set a byte holds. */
export function buttonsOf(mask) {
  return ButtonSet.of(
    ...[
      [ControlButton.Up, 'up'],
      [ControlButton.Down, 'down'],
      [ControlButton.Left, 'left'],
      [ControlButton.Right, 'right'],
      [ControlButton.Attack, 'attack'],
    ]
      .filter(([bit]) => (mask & bit) !== 0)
      .map(([, name]) => name),
  );
}

/** The byte a set is stored as. */
export function maskOf(buttons) {
  return (
    (buttons.up ? ControlButton.Up : 0) |
    (buttons.down ? ControlButton.Down : 0) |
    (buttons.left ? ControlButton.Left : 0) |
    (buttons.right ? ControlButton.Right : 0) |
    (buttons.attack ? ControlButton.Attack : 0)
  );
}

/** From now on the game finds these buttons held whenever it polls: the byte, or what `read()` gives then. */
export function holdButtons({ input }, read) {
  Object.defineProperty(input, 'heldButtons', {
    configurable: true,
    get: () => buttonsOf(typeof read === 'function' ? read() : read),
  });
}

/** An action identity as the pins recorded it: an input identity holds the byte, not the set. */
export function recordedIdentity(identity) {
  return identity?.kind === 'input' ? { ...identity, buttons: maskOf(identity.buttons) } : identity;
}

/**
 * A value with every ButtonSet in it (inside arrays and plain objects) replaced by its byte, as the pins
 * recorded them. A value holding none is returned as it is, so objects the trace compares by identity
 * (a pose, a frame, an artwork variant) stay the same objects.
 */
export function buttonsAsBytes(value, seen = new Set()) {
  if (value instanceof ButtonSet) {
    return maskOf(value);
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
