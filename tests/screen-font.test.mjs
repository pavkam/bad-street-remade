import assert from 'node:assert/strict';
import test from 'node:test';
import { font } from './adapters/node-font.mjs';

test('Canvas text uses fixed spacing for whole lines, including punctuation and blanks', () => {
  for (const text of ['COPYRIGHT © 1987 BEAM SOFTWARE', '1UP  S»', 'Abc: 10 × 2!', ' _ ']) {
    const line = font.print(text);

    assert.deepEqual([line.width, line.height], [text.length * 8, 8]);
    assert.ok(line.pixels.some(Boolean));
  }

  assert.ok(!font.print(' ').pixels.some(Boolean));
});
