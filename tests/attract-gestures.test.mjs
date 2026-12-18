import assert from 'node:assert/strict';
import test from 'node:test';
import { ControlButton, maskOf } from './adapters/buttons.mjs';
import { demoButtons } from '../dist/session/demo-player.js';

const { Up, Down, Left, Right, Attack } = ControlButton;

// The sixteen equally likely draws of the attract demo, in table order
// (a gesture appears once per unit of its weight); the enemies share this random source.
const DRAWS = [
  [Right, 7],
  [Right, 7],
  [Right, 7],
  [Left, 6],
  [Up, 1],
  [Up | Right, 1],
  [Down, 6],
  [Up | Attack, 1],
  [Up | Attack, 1],
  [Up | Attack, 1],
  [Up | Attack, 1],
  [Right | Attack, 1],
  [Right | Attack, 1],
  [Left | Attack, 1],
  [Left | Attack, 1],
  [Left | Attack, 1],
];

test('the attract demo draws each gesture with its table odds and order', () => {
  const asked = [];

  DRAWS.forEach(([buttons, polls], index) => {
    const readButtons = demoButtons((count) => {
      asked.push(count);

      return index;
    });

    const before = asked.length;

    for (let poll = 0; poll < polls; poll++) {
      assert.equal(maskOf(readButtons()), buttons, `draw ${index}, poll ${poll}`);
    }

    assert.equal(asked.length, before + 1);
    readButtons();
    assert.equal(asked.length, before + 2);
  });
  assert.deepEqual(new Set(asked), new Set([DRAWS.length]));
});
