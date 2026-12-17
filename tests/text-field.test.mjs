import assert from 'node:assert/strict';
import test from 'node:test';
import { TextField } from '../dist/lobby/text-field.js';

test('a field takes characters up to its length and shows its cursor in the next cell', () => {
  const field = new TextField(3, 5);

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
  const field = new TextField(3, 5);

  assert.equal(field.press('\b'), 'ignored');
  field.press('A');
  assert.equal(field.press('\b'), 'edited');
  assert.equal(field.text, '   ');
});

test('Enter ends the field, and a key that is no character changes nothing', () => {
  const field = new TextField(3, 5);

  assert.equal(field.press('\r'), 'finished');
  assert.equal(field.press('Tab'), 'ignored');
});

test('a short field ends with the mark for empty, or a blank', () => {
  const empty = new TextField(3, 5);

  empty.finish('?');
  assert.equal(empty.text, '?  ');

  const some = new TextField(3, 5);

  some.press('A');
  some.finish('?');
  assert.equal(some.text, 'A  ');
});

test('the wait runs out after the idle limit and starts again with a key', () => {
  const field = new TextField(3, 3);

  assert.equal(field.waitedOut(), false);
  assert.equal(field.waitedOut(), false);
  field.keyCame();
  assert.equal(field.waitedOut(), false);
  assert.equal(field.waitedOut(), false);
  assert.equal(field.waitedOut(), true);
});
