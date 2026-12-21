import { type Button, type Keyboard, MUSIC_KEY, SOUND_KEY } from './index.js';

/** The keys that are buttons, by their place on the keyboard (`KeyboardEvent.code`). */
const BUTTON_KEYS = new Map<string, Button>([
  ['ArrowUp', 'up'],
  ['ArrowDown', 'down'],
  ['ArrowLeft', 'left'],
  ['ArrowRight', 'right'],
  ['Enter', 'attack'],
  ['Numpad5', 'attack'],
  ['ControlLeft', 'attack'],
  ['ControlRight', 'attack'],
]);

/**
 * How many turns a tap waits for the player after its release. Walking asks for orders once per
 * drawing, every third turn, so a shorter wait would lose a quick press. It also lets a press at the
 * end of a move start the next one, and is too short for a press to surprise anyone later.
 */
const TAP_TURNS = 4;

const CONTROL_KEYS: ReadonlySet<string> = new Set(['ControlLeft', 'ControlRight']);

/** The keys without a character that the game takes; every key that types one is the game's too. */
const NAMED_KEYS: ReadonlySet<string> = new Set([
  ...BUTTON_KEYS.keys(),
  SOUND_KEY,
  MUSIC_KEY,
  'Backspace',
  'Escape',
  'Tab',
]);

/** The characters of the keys that a browser names instead. */
const NAMED_CHARACTERS = new Map([
  ['Enter', '\r'],
  ['Backspace', '\b'],
]);

function checkCode(code: string): void {
  if (typeof code !== 'string') {
    throw new TypeError('Key code must be a string');
  }
}

/** Create an independent input queue. Handlers can be passed directly to a host. */
export function keyboard(): Keyboard {
  const keysDown = new Set<string>();
  const buttons = new Set<Button>();
  const pressed: string[] = [];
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

  return {
    get pendingCount() {
      return pressed.length;
    },

    press(code: string, key = code): boolean {
      checkCode(code);

      if (typeof key !== 'string') {
        throw new TypeError('Key must be a string');
      }

      if (!isGameKey(code, key)) {
        return false;
      }

      const button = BUTTON_KEYS.get(code);

      if (button !== undefined) {
        pushDown(button);
      }

      keysDown.add(code);

      // Control also starts browser shortcuts, so it is a key press only once let go on its own.
      if (!CONTROL_KEYS.has(code)) {
        pressed.push(typedKey(code, key));
      }

      return true;
    },

    takes: isGameKey,

    release(code: string): boolean {
      checkCode(code);

      if (!keysDown.delete(code)) {
        return false;
      }

      // All attack keys operate the same button. Either release clears it.
      const button = BUTTON_KEYS.get(code);

      if (button !== undefined) {
        buttons.delete(button);
      }

      // A shortcut or lost focus releases everything first, so it never gets here.
      if (CONTROL_KEYS.has(code)) {
        pressed.push(code);
      }

      return true;
    },

    releaseAll(): void {
      keysDown.clear();
      buttons.clear();
      tap = undefined;
    },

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
      return pressed.shift();
    },
  };
}

/** Whether the game takes a key: one of its named keys, or one that types a character (not on the number pad). */
function isGameKey(code: string, key: string): boolean {
  return NAMED_KEYS.has(code) || (key.length === 1 && !code.startsWith('Numpad'));
}

/** What a key is to the game: the character it types, a letter as a capital, else its name. */
function typedKey(code: string, key: string): string {
  const character = NAMED_CHARACTERS.get(key) ?? key;

  if (character.length !== 1) {
    return code;
  }

  return /^[a-z]$/.test(character) ? character.toUpperCase() : character;
}
