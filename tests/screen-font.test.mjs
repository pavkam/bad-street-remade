import assert from 'node:assert/strict';
import test from 'node:test';
import { TextField } from '../dist/lobby/text-field.js';
import { font } from './adapters/node-font.mjs';

test('Canvas text uses fixed spacing for whole lines, including punctuation and blanks', () => {
  for (const text of ['COPYRIGHT © 1987 BEAM SOFTWARE', '1UP  S»', 'Abc: 10 × 2!', ' _ ']) {
    const line = font.print(text);

    assert.deepEqual([line.width, line.height], [text.length * 8, 8]);
    assert.ok(line.pixels.some(Boolean));
  }

  assert.ok(!font.print(' ').pixels.some(Boolean));
});

test('a high-score name takes digits and capitals only', () => {
  const field = new TextField(4, 10);

  for (const character of [':', ';', '<', '=', '>', '?', '@', 'a', ' ', 'AB']) {
    assert.equal(field.press(character), 'ignored', character);
  }

  for (const character of ['0', '9', 'A', 'Z']) {
    assert.equal(field.press(character), 'edited', character);
  }

  assert.equal(field.text, '09AZ');
});
