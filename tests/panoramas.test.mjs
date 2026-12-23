import assert from 'node:assert/strict';
import test from 'node:test';
import { streetView } from '../dist/geometry.js';

test('the camera shows a screen of the street, from its left edge to its right one', () => {
  const columns = 116;
  const first = streetView(40, false);
  const last = streetView(columns, false);

  assert.deepEqual(first, { left: 0, top: 0, width: 320, height: 200 });
  assert.deepEqual(last, { left: columns * 8 - 320, top: 0, width: 320, height: 200 });
});
