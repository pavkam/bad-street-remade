import type { Button, PlayKeys } from '../game/index.js';
import { ARROW_KEYS } from '../game/keyboard.js';
import { keyName } from './key-names.js';

/** A set of keys on the Controls page. */
export interface KeySet {
  /** Its name where the choice is kept. */
  readonly id: string;
  readonly name: string;
  readonly keys: PlayKeys;
  /** The attack is in the middle of the four directions, as on a number pad. Otherwise it is below them. */
  readonly cross?: boolean;
}

const CTRL = ['ControlLeft', 'ControlRight'];
const SHIFT = ['ShiftLeft', 'ShiftRight'];

/** The sets the game offers, in the order of the Controls page. A new player has the first. */
export const KEY_SETS: readonly [KeySet, ...KeySet[]] = [
  { id: 'arrows', name: 'ARROWS', keys: ARROW_KEYS },
  {
    id: 'numpad',
    name: 'NUMPAD',
    cross: true,
    keys: {
      up: ['Numpad8'],
      down: ['Numpad2'],
      left: ['Numpad4'],
      right: ['Numpad6'],
      attack: ['Numpad5'],
    },
  },
  {
    id: 'ijklm',
    name: 'IJKLM',
    cross: true,
    keys: { up: ['KeyI'], down: ['KeyM'], left: ['KeyJ'], right: ['KeyL'], attack: ['KeyK'] },
  },
  {
    id: 'wasdx',
    name: 'WASDX',
    cross: true,
    keys: { up: ['KeyW'], down: ['KeyX'], left: ['KeyA'], right: ['KeyD'], attack: ['KeyS'] },
  },
  {
    id: 'ijkl-ctrl',
    name: 'IJKL+CTRL',
    keys: { up: ['KeyI'], down: ['KeyK'], left: ['KeyJ'], right: ['KeyL'], attack: CTRL },
  },
  {
    id: 'wasd-space',
    name: 'WASD+SPACE',
    keys: { up: ['KeyW'], down: ['KeyS'], left: ['KeyA'], right: ['KeyD'], attack: ['Space'] },
  },
];

export const BUTTONS: readonly Button[] = ['up', 'down', 'left', 'right', 'attack'];

// With Ctrl these close the tab or open another, and no page can stop a browser from doing it.
const BROWSER_LETTERS = ['KeyW', 'KeyT', 'KeyN'];

/** Why a key cannot be a button: nobody can play with it, the browser wants it with Ctrl, or it is needed where it is. */
export type Refusal = 'unusable' | 'browser' | 'taken';

/** The letter that must not meet Ctrl in one set of keys, if one does. */
export function browserLetter(keys: PlayKeys): string | undefined {
  const codes = BUTTONS.flatMap((button) => keys[button]);

  return CTRL.some((code) => codes.includes(code))
    ? BROWSER_LETTERS.find((code) => codes.includes(code))
    : undefined;
}

/** Whether every button has a key of its own and the game can take each of them. */
export function playable(keys: PlayKeys): boolean {
  const codes = BUTTONS.flatMap((button) => keys[button]);

  return (
    BUTTONS.every((button) => keys[button].length > 0) &&
    codes.every((code) => keyName(code) !== undefined) &&
    new Set(codes).size === codes.length &&
    // Enter answers the menus, so it can only be the attack.
    BUTTONS.every((button) => button === 'attack' || !keys[button].includes('Enter')) &&
    browserLetter(keys) === undefined
  );
}

/**
 * Give a button another key. If the key had another button, the two change places. Ctrl and Shift count
 * on either side of the keyboard.
 */
export function withKey(keys: PlayKeys, button: Button, code: string): PlayKeys | Refusal {
  if (keyName(code) === undefined || (code === 'Enter' && button !== 'attack')) {
    return 'unusable';
  }

  const codes = [CTRL, SHIFT].find((sides) => sides.includes(code)) ?? [code];
  const next: Record<Button, readonly string[]> = { ...keys, [button]: codes };

  for (const other of BUTTONS) {
    if (other !== button && keys[other].some((key) => codes.includes(key))) {
      const left = keys[other].filter((key) => !codes.includes(key));

      next[other] = left.length > 0 ? left : keys[button].filter((key) => key !== 'Enter');
    }
  }

  if (browserLetter(next) !== undefined) {
    return 'browser';
  }

  // The attack was Enter alone, which cannot take the place of a direction.
  return playable(next) ? next : 'taken';
}
