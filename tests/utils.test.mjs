import assert from 'node:assert/strict';
import test from 'node:test';
import { numberText, validateBoolean } from '../dist/utils.js';

test('numberText pads with spaces and keeps the rightmost decimal places', () => {
  assert.equal(numberText(0, 3), '  0');
  assert.equal(numberText(7, 1), '7');
  assert.equal(numberText(100, 2), ' 0');
  assert.equal(numberText(1234567, 6), '234567');
  assert.equal(numberText(Number.MAX_SAFE_INTEGER, 16), String(Number.MAX_SAFE_INTEGER));
});

test('numberText rejects invalid values and widths before formatting', () => {
  assert.throws(() => numberText('42', 2), {
    name: 'TypeError',
    message: 'value must be a number',
  });
  assert.throws(() => numberText(42, '2'), {
    name: 'TypeError',
    message: 'places must be a number',
  });

  for (const invalid of [-1, 0.5, Infinity, NaN, Number.MAX_SAFE_INTEGER + 1]) {
    assert.throws(() => numberText(invalid, 2), { name: 'RangeError', message: /^value must/ });
    assert.throws(() => numberText(1, invalid), { name: 'RangeError', message: /^places must/ });
  }

  assert.throws(() => numberText(1, 0), RangeError);
  assert.throws(() => numberText(1, Number.MAX_SAFE_INTEGER), RangeError);
});

test('validateBoolean accepts only true and false and names the offending flag', () => {
  for (const flag of [true, false]) {
    validateBoolean(flag, 'flag');
  }

  for (const flag of [0, 1, 'true', 'false', null, undefined, {}]) {
    assert.throws(() => validateBoolean(flag, 'flag'), {
      name: 'TypeError',
      message: 'flag must be a boolean',
    });
  }
});
