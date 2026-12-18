import assert from 'node:assert/strict';
import test from 'node:test';
import { timeoutSteps } from '../dist/streets/entry.js';

test('the shipped timeouts, written in frames, match the step counts of the tapes', () => {
  const recorded = { 48: 3, 128: 8, 240: 15, 320: 20, 480: 30, 640: 40, 1280: 80, 1440: 90 };

  for (const [written, steps] of Object.entries(recorded)) {
    assert.equal(timeoutSteps(Number(written)), steps, written);
  }
});

test('a timeout that is not a whole number of steps is rejected', () => {
  assert.throws(() => timeoutSteps(25), /not a multiple of 16/);
});
