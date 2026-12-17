import assert from 'node:assert/strict';
import { Game } from '../../dist/game/game.js';
import { testHost } from '../../dist/testing/test-host.js';
import { maskOf } from '../adapters/buttons.mjs';
import { pendingKeys } from '../adapters/engine-views.mjs';
import { keyboardSteps, scanCodes } from './keyboard-cases.mjs';

// The game's keyboard at the title menu, given the presses, releases and polls of keyboardSteps().
const ALL_BUTTONS = 31;
const NAMED_KEY = 0x80;
const ON = 255;

/** The value the original's poll leaves in its register: a character's code, or a named key's scan code with the high bit. */
function menuValueOf(key) {
  if (key === undefined) {
    return 0;
  }

  return key.length === 1 ? key.charCodeAt(0) : scanCodes[key] | NAMED_KEY;
}

const MODIFIERS = /^(Control|Shift|Alt)|^CapsLock$/;
const NUMBER_PAD_BUTTONS = new Set(['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Numpad5']);
const DOS_KEY_BUFFER = 15;
/** The keys that always bring a character: a browser names none of them by its place alone. */
const TYPING_KEYS = /^(?!Arrow|Numpad|F\d|Escape|Tab)/;

/**
 * Whether a page can produce this press. The original's keyboard had four things a browser has not: the
 * number pad typed a digit with its arrows (and the game ignored it there), a modifier arrived as a key,
 * a key that types could come without its character, and presses past the fifteenth were lost. Ctrl-X is
 * the page's own (tests/browser-game.test.mjs).
 */
function canHappen(key, character, pressesSincePoll) {
  return !(
    MODIFIERS.test(key) ||
    character === '\x18' ||
    (character === undefined && TYPING_KEYS.test(key)) ||
    (NUMBER_PAD_BUTTONS.has(key) && character !== undefined && character !== '5') ||
    pressesSincePoll >= DOS_KEY_BUFFER
  );
}

/**
 * The answers of the game's keyboard to the steps, in the original's format; undefined for a poll after a
 * press that a page cannot produce (it is left out).
 */
export function playKeyboard() {
  const { environment, keyboard, speaker } = testHost();
  const game = new Game({}, environment);
  const answers = [];
  let presses = 0;
  let leftOut = false;

  for (const [step, key, character] of keyboardSteps()) {
    if (step === 'press') {
      if (canHappen(key, character, presses++)) {
        assert.ok(keyboard.press(key, character), `the game takes ${key}`);
      } else {
        leftOut = true;
      }
    } else if (step === 'release') {
      keyboard.release(key);
    } else {
      const answer = [
        menuValueOf(game.pollKey()),
        ALL_BUTTONS ^ maskOf(keyboard.heldButtons()),
        game.audio.soundEnabled ? ON : 0,
        game.audio.musicEnabled ? ON : 0,
        speaker.requests.filter(({ kind }) => kind === 'silence').length,
        pendingKeys(keyboard),
      ].join(' ');

      answers.push(leftOut ? undefined : answer);
      presses = 0;
      leftOut = false;
    }
  }

  return answers;
}
