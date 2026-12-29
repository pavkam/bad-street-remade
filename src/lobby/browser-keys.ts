import type { PlayKeys } from '../game/index.js';
import type { KeyStore } from './index.js';
import { BUTTONS, playable } from './key-sets.js';

// Every page of the site shares one storage, so the entry carries the name of the game.
const STORAGE_KEY = 'bad-street-remade.keys';

/** Anyone can write to the browser's storage. Only keys the player could have chosen come back. */
function isPlayKeys(entry: unknown): entry is PlayKeys {
  if (typeof entry !== 'object' || entry === null) {
    return false;
  }

  const keys = entry as Partial<Record<string, unknown>>;

  return (
    BUTTONS.every((button) => {
      const codes = keys[button];

      return Array.isArray(codes) && codes.every((code) => typeof code === 'string');
    }) && playable(entry as PlayKeys)
  );
}

/**
 * The player's keys in this browser. A browser can refuse to store anything, as some do in a private
 * window. The keys then last until the player quits.
 */
export const browserKeys: KeyStore = {
  read() {
    try {
      const saved: unknown = JSON.parse(localStorage.getItem(STORAGE_KEY) ?? 'null');

      if (typeof saved !== 'object' || saved === null) {
        return undefined;
      }

      const { choice, own, cross } = saved as Partial<Record<string, unknown>>;

      return typeof choice === 'string'
        ? { choice, own: isPlayKeys(own) ? own : undefined, cross: cross === true }
        : undefined;
    } catch {
      return undefined;
    }
  },
  write(saved) {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(saved));
    } catch (error) {
      console.warn('The keys could not be saved', error);
    }
  },
};
