import assert from 'node:assert/strict';
import test from 'node:test';
import { menu, stageStart } from '../dist/game/ui/screen-text.js';

// What the screens say of the values they show (a street, a player count, a stage number). These
// cases pin the text against the stored-character arithmetic of the original (digits start at ASCII 48).
const textOf = (lines, text) => lines.find((line) => line.text.includes(text))?.text;

test('menu text shows the street, the player count and the plural S', () => {
  for (const street of [0, 1, 7]) {
    for (const players of [1, 2]) {
      const lines = menu({ street, players, controls: 'keyboard' });

      assert.equal(textOf(lines, 'STAGE'), `STAGE ${String(street + 1)}`);
      assert.equal(
        textOf(lines, 'PLAYER'),
        `${String(players)} PLAYER${players === 1 ? ' ' : 'S'}`,
      );
    }
  }
});

test('the menu names the controls', () => {
  assert.equal(
    textOf(menu({ street: 0, players: 1, controls: 'keyboard' }), 'KEYBOARD'),
    'KEYBOARD   ',
  );
  assert.equal(
    textOf(menu({ street: 0, players: 1, controls: 'joystick' }), 'JOYSTICK'),
    'JOYSTICK',
  );
});

test('stage start label blanks a zero tens digit', () => {
  for (const stage of [0, 5, 10, 42, 99]) {
    assert.equal(
      stageStart(stage)[0].text,
      `STAGE ${stage < 10 ? ' ' : String(Math.floor(stage / 10))}${String(stage % 10)}`,
    );
  }
});
