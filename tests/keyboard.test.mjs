import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { Game } from '../dist/game.js';
import { BrowserKeyboard } from '../dist/keyboard/browser-keyboard.js';
import { testHost } from '../dist/testing.js';
import { maskOf } from './adapters/buttons.mjs';
import { pendingKeys } from './adapters/engine-views.mjs';
import { keyboardSteps, scanCodes } from './replays/keyboard-cases.mjs';
import { RECORDED_HALF } from './graphics.mjs';

// The original's key poll routine (tools/reference/record-keyboard.mjs, run at the title menu on the original's
// own code) answered each poll step of keyboardSteps() with the key delivered, the controls byte (active
// low), the sound and music switches, the speaker silences and the keys left in its buffer; or with the
// exit of Ctrl-X. The game's keyboard gets the same presses, releases and polls.
const fixture = JSON.parse(
  readFileSync(new URL('./fixtures/keyboard.json', import.meta.url), 'utf8'),
);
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
function play() {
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

test("keyboard polls and hotkeys are the original's, for every press a page can produce", () => {
  const answers = play();
  const compared = answers.filter((answer) => answer !== undefined);

  assert.equal(answers.length, fixture[RECORDED_HALF].length);
  assert.equal(compared.length, 120);
  assert.deepEqual(
    compared,
    fixture[RECORDED_HALF].filter((_, index) => answers[index] !== undefined),
  );
});

test('the buttons a caller was given stay as they were when later keys go down and up', () => {
  const keyboard = new BrowserKeyboard();

  keyboard.press('ArrowRight');
  const before = keyboard.heldButtons();

  keyboard.press('Enter', 'Enter');
  keyboard.release('ArrowRight');
  assert.deepEqual([...before], ['right']);
  assert.deepEqual([...keyboard.heldButtons()], ['attack']);
});

test('the keyboard takes the keys of the game and leaves the others to the page', () => {
  const keyboard = new BrowserKeyboard();

  for (const [code, key] of [
    ['F5', 'F5'],
    ['NumpadEnter', 'Enter'],
    ['Numpad4', '4'],
    ['ShiftLeft', 'Shift'],
  ]) {
    assert.equal(keyboard.press(code, key), false, code);
    assert.equal(keyboard.release(code), false, code);
  }

  assert.equal(keyboard.nextKey(), undefined);
  assert.equal(keyboard.release('Enter'), false, 'a key that was not pressed here');

  for (const [code, key] of [
    ['KeyQ', 'a'],
    ['Enter', 'Enter'],
    ['Backspace', 'Backspace'],
    ['ArrowUp', 'ArrowUp'],
    ['KeyE', 'é'],
  ]) {
    assert.equal(keyboard.press(code, key), true, code);
  }

  assert.deepEqual(
    Array.from({ length: 6 }, () => keyboard.nextKey()),
    ['A', '\r', '\b', 'ArrowUp', 'é', undefined],
  );
  keyboard.releaseAll();
  assert.equal(keyboard.heldButtons().size, 0);
  assert.equal(keyboard.release('ArrowUp'), false);
});
