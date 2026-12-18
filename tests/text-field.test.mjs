import assert from 'node:assert/strict';
import test from 'node:test';
import { textField } from '../dist/lobby/text-field.js';

test('a field takes characters up to its length and shows its cursor in the next cell', () => {
  const field = textField(3);

  assert.equal(field.press('A'), 'edited');
  assert.equal(field.shown(true), 'A_ ');
  assert.equal(field.shown(false), 'A  ');
  field.press('B');
  field.press('C');
  assert.equal(field.press('D'), 'edited');
  assert.equal(field.text, 'ABC');
  assert.equal(field.shown(true), 'ABC');
});

test('erase takes the last letter back, and does nothing on an empty field', () => {
  const field = textField(3);

  assert.equal(field.press('\b'), 'ignored');
  field.press('A');
  assert.equal(field.press('\b'), 'edited');
  assert.equal(field.text, '');
  assert.equal(field.shown(), '   ');
});

test('Enter ends the field, and a key that is no character changes nothing', () => {
  const field = textField(3);

  assert.equal(field.press('\r'), 'finished');
  assert.equal(field.press('Tab'), 'ignored');
});

test('field validation rejects invalid lengths, keys and cursor flags', () => {
  assert.throws(() => textField(0), RangeError);
  const field = textField(3);

  assert.throws(() => field.press(4), TypeError);
  assert.throws(() => field.shown(1), TypeError);
  assert.equal(field.shown(), '   ');
});
