import type { Button, Keyboard, PlayKeys } from '../game/index.js';
import type { KeyStore } from './index.js';
import { KEY_SETS, type KeySet, type Refusal, withKey } from './key-sets.js';

const OWN = 'own';

/** The keys the player plays with, one of the game's sets or their own. */
export interface KeyChoice {
  readonly current: KeySet;
  /** Go on to the next set, or back with -1. */
  turn(step: 1 | -1): void;
  /** Give a button another key, which makes the set the player's own. */
  change(button: Button, code: string): Refusal | undefined;
}

/** The player's own keys lie as in the set they were made from. */
function ownSet(keys: PlayKeys, cross = false): KeySet {
  return { id: OWN, name: 'MY KEYS', keys, cross };
}

/** Keep the keyboard, the store and the Controls page on the same keys. */
export function keyChoice(keyboard: Pick<Keyboard, 'keys'>, store?: KeyStore): KeyChoice {
  const saved = store?.read();
  let own: KeySet | undefined = saved?.own && ownSet(saved.own, saved.cross);
  const sets = (): readonly KeySet[] => (own ? [...KEY_SETS, own] : KEY_SETS);
  let current = sets().find(({ id }) => id === saved?.choice) ?? KEY_SETS[0];

  keyboard.keys = current.keys;

  function choose(set: KeySet): void {
    current = set;
    keyboard.keys = set.keys;
    store?.write({ choice: set.id, own: own?.keys, cross: own?.cross });
  }

  return {
    get current() {
      return current;
    },
    turn(step) {
      const all = sets();
      const place = (all.indexOf(current) + step + all.length) % all.length;

      choose(all[place] ?? KEY_SETS[0]);
    },
    change(button, code) {
      const keys = withKey(current.keys, button, code);

      if (typeof keys === 'string') {
        return keys;
      }

      // The key it had already changes nothing.
      if (keys[button].join() !== current.keys[button].join()) {
        own = ownSet(keys, current.cross);
        choose(own);
      }

      return undefined;
    },
  };
}
