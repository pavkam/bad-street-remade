import type { Button, Keyboard } from '../keyboard/index.js';

/** A keyboard nobody presses a key on. */
export const NO_KEYS: Keyboard = {
  heldButtons: () => new Set<Button>(),
  nextKey: () => undefined,
};
