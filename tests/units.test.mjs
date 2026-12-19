import assert from 'node:assert/strict';
import test from 'node:test';
import { step } from '../dist/units/shared/frames.js';
import { timeoutSteps } from '../dist/playfield/street-units.js';

test('the shipped timeouts, written in milliseconds, match the step counts of the tapes', () => {
  const recorded = {
    2667: 3,
    7111: 8,
    13333: 15,
    17778: 20,
    26667: 30,
    35556: 40,
    71111: 80,
    80000: 90,
  };

  for (const [written, steps] of Object.entries(recorded)) {
    assert.equal(timeoutSteps(Number(written)), steps, written);
  }
});

test('timeouts accept positive milliseconds and round to the nearest street pulse', () => {
  assert.equal(timeoutSteps(25), 1);
  assert.equal(timeoutSteps(1800), 2);
  assert.throws(() => timeoutSteps(0), RangeError);
  assert.throws(() => timeoutSteps(-5), RangeError);
  assert.throws(() => timeoutSteps('5'), TypeError);
});

test('a pose preserves the authored duration and speed until the move plays', () => {
  const pose = {};

  assert.deepEqual(step(pose), { pose });
  const move = { milliseconds: 139, unitsPerSecond: 67.5, shift: -4 };

  assert.deepEqual(step(pose, move), { ...move, pose });
  assert.throws(() => step(pose, { unitsPerSecond: Infinity }), RangeError);
  assert.throws(() => step(pose, { unitsPerSecond: 60, stop: true }), /stop/);
  assert.throws(() => step(pose, { shift: 2, ground: true }), /ground/);
  assert.throws(() => step(pose, { shift: 0.1 }), RangeError);
  assert.throws(() => step(pose, { milliseconds: 0 }), RangeError);
  assert.throws(() => step(pose, { milliseconds: '1' }), TypeError);
});
