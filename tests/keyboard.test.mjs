import assert from 'node:assert/strict';
import test from 'node:test';
import { keyboard as createKeyboard } from '../dist/game/keyboard.js';
import { testHost } from '../dist/testing/test-host.js';
import { game as createGame } from '../dist/game/game.js';

test('polling applies all hotkeys in order and returns the last typed key', () => {
  const { keyboard, audio, pollKey } = createGame(testHost());

  assert.equal(audio.soundEnabled, true);
  assert.equal(audio.musicEnabled, true);

  for (const code of ['F1', 'F2', 'F1', 'ArrowDown']) {
    keyboard.press(code);
  }

  keyboard.press('KeyX', 'x');
  assert.equal(pollKey(), 'X');
  assert.equal(audio.soundEnabled, true);
  assert.equal(audio.musicEnabled, false);
  assert.equal(pollKey(), undefined);
  assert.deepEqual([...keyboard.heldButtons()], ['down']);
  keyboard.releaseAll();
  assert.equal(keyboard.heldButtons().size, 0);
});

test('either attack release clears the shared button without dropping queued presses', () => {
  for (const release of ['Enter', 'Numpad5']) {
    const keyboard = createKeyboard();

    keyboard.press('Enter');
    keyboard.press('Numpad5', 'Clear');
    assert.deepEqual([...keyboard.heldButtons()], ['attack']);
    assert.ok(keyboard.release(release));
    assert.equal(keyboard.heldButtons().size, 0);
    assert.deepEqual([keyboard.nextKey(), keyboard.nextKey()], ['\r', 'Numpad5']);
  }
});

test('either Control key is the attack button and a named key to the menus', () => {
  for (const code of ['ControlLeft', 'ControlRight']) {
    const keyboard = createKeyboard();

    assert.equal(keyboard.press(code, 'Control'), true);
    assert.deepEqual([...keyboard.heldButtons()], ['attack']);
    assert.equal(keyboard.nextKey(), undefined, 'a shortcut may be starting');
    assert.equal(keyboard.release(code), true);
    assert.equal(keyboard.heldButtons().size, 0);
    assert.equal(keyboard.nextKey(), code);

    keyboard.press(code, 'Control');
    keyboard.releaseAll();
    keyboard.release(code);
    assert.equal(keyboard.nextKey(), undefined, 'a shortcut or lost focus selects nothing');
  }
});

test('the buttons a caller was given stay as they were when later keys go down and up', () => {
  const keyboard = createKeyboard();

  keyboard.press('ArrowRight');
  const before = keyboard.heldButtons();

  keyboard.press('Enter', 'Enter');
  keyboard.release('ArrowRight');
  assert.deepEqual([...before], ['right']);
  assert.deepEqual([...keyboard.heldButtons()], ['attack']);
});

test('the keyboard takes the keys of the game and leaves the others to the page', () => {
  const keyboard = createKeyboard();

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

test('keyboard handlers work detached and reject invalid input before changing state', () => {
  const keys = createKeyboard();
  const { press, release, nextKey, heldButtons, releaseAll } = keys;

  assert.equal(press('Enter'), true);
  assert.throws(() => press('ArrowRight', null), TypeError);
  assert.throws(() => press(1, 'a'), TypeError);
  assert.throws(() => release({}), TypeError);
  assert.equal(keys.pendingCount, 1);
  assert.deepEqual([...heldButtons()], ['attack']);
  assert.equal(release('Enter'), true);
  releaseAll();
  assert.equal(nextKey(), '\r');
  assert.equal(keys.pendingCount, 0);
});

const buttonsNow = (keys) => [...(keys.unansweredTap() ?? keys.heldButtons())].sort();

test('a tap waits for the player with the directions it was pressed with', () => {
  const keys = createKeyboard();

  keys.press('ArrowRight');
  assert.deepEqual(buttonsNow(keys), ['right']);
  keys.answerTap();
  keys.press('Enter');
  keys.release('Enter');
  keys.release('ArrowRight');
  assert.equal(keys.heldButtons().size, 0, 'both keys are up before the player looks');
  keys.endTurn();
  keys.press('ArrowLeft');
  assert.deepEqual(buttonsNow(keys), ['attack', 'right'], 'a later direction does not replace it');
  assert.deepEqual(buttonsNow(keys), ['attack', 'right'], 'asking does not use it up');
  keys.answerTap();
  assert.deepEqual(buttonsNow(keys), ['left'], 'it was answered, so only the held key counts');
});

test('a tap is forgotten a few turns after its release, and at once with the focus', () => {
  const keys = createKeyboard();

  keys.press('Enter');

  for (let turn = 0; turn < 20; turn++) {
    keys.endTurn();
  }

  keys.release('Enter');
  keys.endTurn();
  keys.endTurn();
  keys.endTurn();
  assert.deepEqual(buttonsNow(keys), ['attack'], 'the wait starts at the release');

  keys.press('ArrowUp');
  keys.release('ArrowUp');

  for (let turn = 0; turn < 4; turn++) {
    keys.endTurn();
  }

  assert.deepEqual(buttonsNow(keys), []);

  keys.press('Enter');
  keys.releaseAll();
  assert.deepEqual(buttonsNow(keys), []);
});

test('rolling from one arrow to the other leaves no tap of both', () => {
  const keys = createKeyboard();

  keys.press('ArrowRight');
  keys.answerTap();
  keys.press('ArrowLeft');
  keys.release('ArrowRight');
  assert.deepEqual(buttonsNow(keys), ['left']);
  keys.release('ArrowLeft');
  assert.deepEqual(buttonsNow(keys), []);
});

test('only a fresh press of the attack button counts as another', () => {
  const keys = createKeyboard();

  keys.press('Enter');
  keys.press('ControlLeft', 'Control');
  keys.press('Enter');
  assert.equal(keys.attackPresses, 1, 'the button was down already');
  keys.release('Enter');
  keys.press('Enter');
  assert.equal(keys.attackPresses, 2);
});
