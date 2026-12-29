import type { PlayKeys } from '../game/index.js';

const LETTERS = Array.from('ABCDEFGHIJKLMNOPQRSTUVWXYZ');
const DIGITS = Array.from('0123456789');

/** What is printed on every key that can be a button, by its place on the keyboard. */
const NAMES: ReadonlyMap<string, string> = new Map([
  ...LETTERS.map((letter) => [`Key${letter}`, letter] as const),
  ...DIGITS.map((digit) => [`Digit${digit}`, digit] as const),
  ...DIGITS.map((digit) => [`Numpad${digit}`, `NUM ${digit}`] as const),
  ['NumpadAdd', 'NUM +'],
  ['NumpadSubtract', 'NUM -'],
  ['NumpadMultiply', 'NUM *'],
  ['NumpadDivide', 'NUM /'],
  ['NumpadDecimal', 'NUM .'],
  ['NumpadEnter', 'NUM ENT'],
  ['ArrowUp', 'UP'],
  ['ArrowDown', 'DOWN'],
  ['ArrowLeft', 'LEFT'],
  ['ArrowRight', 'RIGHT'],
  ['Space', 'SPACE'],
  ['Enter', 'ENTER'],
  ['ControlLeft', 'CTRL'],
  ['ControlRight', 'CTRL'],
  ['ShiftLeft', 'SHIFT'],
  ['ShiftRight', 'SHIFT'],
  ['Comma', ','],
  ['Period', '.'],
  ['Slash', '/'],
  ['Semicolon', ';'],
  ['Quote', "'"],
  ['BracketLeft', '['],
  ['BracketRight', ']'],
  ['Backslash', '\\'],
  ['Minus', '-'],
  ['Equal', '='],
  ['Backquote', '`'],
]);

/** What is printed on a key, or nothing for a key that cannot be a button. */
export function keyName(code: string): string | undefined {
  return NAMES.get(code);
}

/** The names of the keys of one button. Both Ctrl keys are one name. */
export function keyNames(codes: readonly string[]): readonly string[] {
  return [...new Set(codes.map((code) => NAMES.get(code) ?? '?'))];
}

/** The keys of one button in a few letters: `SPACE`, `ENT/CTRL`. */
export function buttonName(codes: readonly string[]): string {
  const names = keyNames(codes);

  return names.length > 1
    ? names.map((name) => (name === 'ENTER' ? 'ENT' : name)).join('/')
    : names.join('');
}

/** The four directions in a few letters: `ARROWS`, `WASD`. */
export function directionsName({ up, left, down, right }: PlayKeys): string {
  const codes = [up, left, down, right].map(([code = '']) => code);

  if (codes.every((code) => code.startsWith('Arrow'))) {
    return 'ARROWS';
  }

  if (codes.every((code) => code.startsWith('Numpad'))) {
    return 'NUMPAD';
  }

  const names = codes.map((code) => NAMES.get(code) ?? '?');

  return names.every((name) => name.length === 1) ? names.join('') : 'MY KEYS';
}
