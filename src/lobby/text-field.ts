import { LEAVE_KEY } from '../game/index.js';
import { validateBoolean, validateInteger } from '../utils.js';

/** A short entry accepts uppercase letters and digits, with a cursor after the last letter. */
export function textField(length: number): {
  readonly text: string;
  press(key: string): 'edited' | 'ignored' | 'finished';
  shown(underscore?: boolean): string;
} {
  validateInteger(length, 'length', 1);

  let text = '';

  return {
    get text() {
      return text;
    },
    press(key) {
      if (typeof key !== 'string') {
        throw new TypeError('key must be a string');
      }

      if (key === '\r' || key === LEAVE_KEY) {
        return 'finished';
      }

      if (key === '\b' && text.length > 0) {
        text = text.slice(0, -1);

        return 'edited';
      }

      if (!/^[0-9A-Z]$/.test(key)) {
        return 'ignored';
      }

      // A full field still redraws the cursor when a valid character arrives.
      if (text.length < length) {
        text += key;
      }

      return 'edited';
    },
    shown(underscore = false) {
      validateBoolean(underscore, 'underscore');

      return (underscore && text.length < length ? `${text}_` : text).padEnd(length);
    },
  };
}
