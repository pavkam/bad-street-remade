import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { BrowserKeyboard } from '../dist/keyboard/browser-keyboard.js';
import { playKeyboard } from './replays/keyboard.mjs';

// The baseline (written by tools/baseline/write-baseline.mjs) holds, for each poll step of keyboardSteps(), the
// key delivered, the controls byte (active low), the sound and music switches, the speaker silences and the
// keys left in the buffer; or the exit of Ctrl-X. It was first the original's answers at its title menu.
const fixture = JSON.parse(
  readFileSync(new URL('./fixtures/keyboard.json', import.meta.url), 'utf8'),
);

test('keyboard polls and hotkeys keep their baseline, for every press a page can produce', () => {
  const answers = playKeyboard();
  const compared = answers.filter((answer) => answer !== undefined);

  assert.equal(answers.length, fixture.length);
  assert.equal(compared.length, 120);
  assert.deepEqual(
    compared,
    fixture.filter((_, index) => answers[index] !== undefined),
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
