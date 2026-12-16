import assert from 'node:assert/strict';
import test from 'node:test';
import { ControlButton, maskOf } from './adapters/buttons.mjs';
import { drawAttractGesture } from '../dist/game/input/attract-gestures.js';

const { Up, Down, Left, Right, Attack } = ControlButton;

// The sixteen equally likely draws of the attract demo, in the order the original's table had
// them (a gesture appears once per unit of its weight); the enemies share this random source.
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

test('the attract demo draws each gesture with its original odds and order', () => {
  const asked = [];

  DRAWS.forEach(([buttons, polls], index) => {
    const gesture = drawAttractGesture((count) => {
      asked.push(count);

      return index;
    });

    assert.deepEqual(
      [maskOf(gesture.buttons), gesture.polls],
      [buttons, polls],
      `draw ${String(index)}`,
    );
  });
  assert.deepEqual(new Set(asked), new Set([DRAWS.length]));
});
