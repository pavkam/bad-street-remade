import type { Button, Keyboard, KeyboardPurpose, KeyPress, PlayKeys } from './index.js';

/** The keys of a new player, by their place on the keyboard (`KeyboardEvent.code`). */
export const ARROW_KEYS: PlayKeys = {
  up: ['ArrowUp'],
  down: ['ArrowDown'],
  left: ['ArrowLeft'],
  right: ['ArrowRight'],
  attack: ['Enter', 'ControlLeft', 'ControlRight'],
};

const BUTTONS: readonly Button[] = ['up', 'down', 'left', 'right', 'attack'];

/**
 * How many turns a tap waits for the player after its release. Walking asks for orders once per
 * drawing, every third turn, so a shorter wait would lose a quick press. It also lets a press at the
 * end of a move start the next one, and is too short for a press to surprise anyone later.
 */
const TAP_TURNS = 4;

const CONTROL_KEYS: ReadonlySet<string> = new Set(['ControlLeft', 'ControlRight']);

/**
 * The keys without a character that the menus take, whichever keys play the game; every key that types
 * one is the game's too.
 */
const NAMED_KEYS: ReadonlySet<string> = new Set([
  'ArrowUp',
  'ArrowDown',
  'ArrowLeft',
  'ArrowRight',
  'Enter',
  'Backspace',
  'Escape',
  'Tab',
]);

/** The characters of the keys that a browser names instead. */
const NAMED_CHARACTERS = new Map([
  ['Enter', '\r'],
  ['Backspace', '\b'],
]);

const NUMBER_PAD = 'Numpad';
/** The page and the browser keep these, even while the player picks a key. */
const FUNCTION_KEY = /^F\d+$/;
/** What initials are made of. */
const LETTER = /^[0-9A-Z]$/;

function checkCode(code: string): void {
  if (typeof code !== 'string') {
    throw new TypeError('Key code must be a string');
  }
}

/** The button of each key. Enter always attacks. */
function buttonsByKey(keys: PlayKeys): ReadonlyMap<string, Button> {
  return new Map([
    ...BUTTONS.flatMap((button) => keys[button].map((code) => [code, button] as const)),
    ['Enter', 'attack'],
  ]);
}

/** Create an independent input queue. Handlers can be passed directly to a host. */
export function keyboard(): Keyboard {
  let keys = ARROW_KEYS;
  let buttonOf = buttonsByKey(keys);
  let purpose: KeyboardPurpose = 'play';
  const keysDown = new Set<string>();
  const buttons = new Set<Button>();
  const pressed: KeyPress[] = [];
  let tap: { readonly buttons: ReadonlySet<Button>; turnsLeft: number } | undefined;
  let attackPresses = 0;

  const areHeld = (tapped: ReadonlySet<Button>): boolean =>
    [...tapped].every((button) => buttons.has(button));

  function pushDown(button: Button): void {
    if (buttons.has(button)) {
      return;
    }

    buttons.add(button);

    if (button === 'attack') {
      attackPresses++;
    }

    const opposed =
      (buttons.has('up') && buttons.has('down')) || (buttons.has('left') && buttons.has('right'));

    // Rolling from one arrow to the other holds both for a moment, which asks for nothing. Another
    // direction does not wipe out a tap that still waits, but an attack always speaks for itself.
    if (!opposed && (!tap || button === 'attack' || areHeld(tap.buttons))) {
      tap = { buttons: new Set(buttons), turnsLeft: TAP_TURNS };
    }
  }

  /** Whether the game takes a key: a button, a key of the menus, or one that types a character (not on the number pad). */
  function takes(code: string, key: string): boolean {
    if (purpose === 'pick') {
      return !FUNCTION_KEY.test(code);
    }

    return (
      buttonOf.has(code) ||
      NAMED_KEYS.has(code) ||
      (key.length === 1 && !code.startsWith(NUMBER_PAD))
    );
  }

  function releaseAll(): void {
    keysDown.clear();
    buttons.clear();
    tap = undefined;
  }

  return {
    get keys() {
      return keys;
    },

    set keys(next) {
      releaseAll();
      keys = next;
      buttonOf = buttonsByKey(next);
    },

    get purpose() {
      return purpose;
    },

    set purpose(next) {
      // A key held from before must not be picked when it is let go.
      if (next === 'pick') {
        releaseAll();
      }

      purpose = next;
    },

    get pendingCount() {
      return pressed.length;
    },

    press(code: string, key = code): boolean {
      checkCode(code);

      if (typeof key !== 'string') {
        throw new TypeError('Key must be a string');
      }

      const taken = takes(code, key);

      // A key that cannot be picked is queued too, so that the menu can say so.
      if (!taken && purpose !== 'pick') {
        return false;
      }

      const button = buttonOf.get(code);
      const typed = typedKey(code, key);
      const spells = purpose === 'type' && LETTER.test(typed);

      if (button !== undefined && purpose !== 'pick' && !spells) {
        pushDown(button);
      }

      keysDown.add(code);

      // Control also starts browser shortcuts, so it is a key press only once let go on its own.
      if (!CONTROL_KEYS.has(code)) {
        pressed.push({ key: typed, code, button });
      }

      return taken;
    },

    takes,

    plays(code: string): boolean {
      return buttonOf.has(code);
    },

    playsWithControl(code: string): boolean {
      const button = buttonOf.get(code);

      return (
        button !== undefined &&
        button !== 'attack' &&
        [...CONTROL_KEYS].some((control) => buttonOf.has(control))
      );
    },

    release(code: string): boolean {
      checkCode(code);

      if (!keysDown.delete(code)) {
        return false;
      }

      // All attack keys operate the same button. Either release clears it.
      const button = buttonOf.get(code);

      if (button !== undefined) {
        buttons.delete(button);
      }

      // A shortcut or lost focus releases everything first, so it never gets here.
      if (CONTROL_KEYS.has(code)) {
        pressed.push({ key: code, code, button });
      }

      return true;
    },

    releaseAll,

    heldButtons(): ReadonlySet<Button> {
      return new Set(buttons);
    },

    unansweredTap(): ReadonlySet<Button> | undefined {
      return tap && !areHeld(tap.buttons) ? new Set(tap.buttons) : undefined;
    },

    answerTap(): void {
      tap = undefined;
    },

    get attackPresses() {
      return attackPresses;
    },

    endTurn(): void {
      // The wait starts once a button is up. Until then the held buttons say it all.
      if (tap && !areHeld(tap.buttons) && --tap.turnsLeft === 0) {
        tap = undefined;
      }
    },

    nextKey(): string | undefined {
      return pressed.shift()?.key;
    },

    nextPress(): KeyPress | undefined {
      return pressed.shift();
    },
  };
}

/**
 * What a key is to the game: the character it types, a letter as a capital, else its name. The number
 * pad types nothing: its keys are buttons, and change their characters with Num Lock.
 */
function typedKey(code: string, key: string): string {
  if (code.startsWith(NUMBER_PAD)) {
    return code;
  }

  const character = NAMED_CHARACTERS.get(key) ?? key;

  if (character.length !== 1) {
    return code;
  }

  return /^[a-z]$/.test(character) ? character.toUpperCase() : character;
}
