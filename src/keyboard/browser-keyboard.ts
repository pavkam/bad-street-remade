import type { Button, Keyboard, KeySource } from './index.js';

/** The keys that are buttons, by their place on the keyboard (`KeyboardEvent.code`). */
const BUTTON_KEYS: Readonly<Partial<Record<string, Button>>> = {
  ArrowUp: 'up',
  ArrowDown: 'down',
  ArrowLeft: 'left',
  ArrowRight: 'right',
  Enter: 'attack',
  Numpad5: 'attack',
};

/** The keys without a character that the game takes; every key that types one is the game's too. */
const NAMED_KEYS: ReadonlySet<string> = new Set([
  ...Object.keys(BUTTON_KEYS),
  'F1',
  'F2',
  'Backspace',
  'Escape',
  'Tab',
]);

/** The characters of the keys that a browser names instead. */
const NAMED_CHARACTERS: Readonly<Partial<Record<string, string>>> = {
  Enter: '\r',
  Backspace: '\b',
};

/** The keyboard of a browser: the page passes it the keys, and the game reads them when it looks. */
export class BrowserKeyboard implements Keyboard, KeySource {
  /** The keys down now that the game took, by their place. */
  private readonly keysDown = new Set<string>();
  private readonly buttons = new Set<Button>();
  /** The keys pressed that the game has not taken yet, oldest first. */
  private readonly pressed: string[] = [];

  press(code: string, key = code): boolean {
    if (!isGameKey(code, key)) {
      return false;
    }

    const button = BUTTON_KEYS[code];

    if (button !== undefined) {
      this.buttons.add(button);
    }

    this.keysDown.add(code);
    this.pressed.push(typedKey(code, key));

    return true;
  }

  release(code: string): boolean {
    if (!this.keysDown.delete(code)) {
      return false;
    }

    // Both attack keys operate the same button. Either release clears it.
    const button = BUTTON_KEYS[code];

    if (button !== undefined) {
      this.buttons.delete(button);
    }

    return true;
  }

  releaseAll(): void {
    this.keysDown.clear();
    this.buttons.clear();
  }

  heldButtons(): ReadonlySet<Button> {
    return new Set(this.buttons);
  }

  nextKey(): string | undefined {
    return this.pressed.shift();
  }
}

/** Whether the game takes a key: one of its named keys, or one that types a character (not on the number pad). */
function isGameKey(code: string, key: string): boolean {
  return NAMED_KEYS.has(code) || (key.length === 1 && !code.startsWith('Numpad'));
}

/** What a key is to the game: the character it types, a letter as a capital, else its name. */
function typedKey(code: string, key: string): string {
  const character = NAMED_CHARACTERS[key] ?? key;

  if (character.length !== 1) {
    return code;
  }

  return /^[a-z]$/.test(character) ? character.toUpperCase() : character;
}
