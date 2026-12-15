import type { GameKey } from './key-codes.js';

/** Control-letter codes count from 1, so `Ctrl+A` types the character with code 1. */
const CONTROL_LETTER_BASE = 'A'.charCodeAt(0) - 1;

export interface KeyPress {
  readonly code: GameKey;
  readonly key: string;
  readonly ctrlKey: boolean;
  readonly altKey: boolean;
}

/** The character a key press types into the game, if any: letters with Ctrl, text, Enter and Backspace. */
export function typedCharacter({ code, key, ctrlKey, altKey }: KeyPress): string | undefined {
  const letter = /^Key(?<letter>[A-Z])$/.exec(code)?.groups?.letter;

  if (ctrlKey && letter) {
    return String.fromCharCode(letter.charCodeAt(0) - CONTROL_LETTER_BASE);
  }

  if (altKey) {
    return undefined;
  }

  if (key.length === 1) {
    return key;
  }

  if (code === 'Enter') {
    return '\r';
  }

  return code === 'Backspace' ? '\b' : undefined;
}
