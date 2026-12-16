import assert from 'node:assert/strict';
import test from 'node:test';
import { timeoutSteps } from '../dist/game/entities/entry.js';
import { GameParameters } from '../dist/game/parameters.js';
import { seconds } from '../dist/game/units.js';

test('seconds are a whole number of updates, or an error', () => {
  assert.equal(GameParameters.stage.updatesPerClockSecond, 50);
  assert.equal(seconds(1), 50);
  assert.equal(seconds(12.8), 640);
  assert.equal(seconds(0.02), 1);
  assert.throws(() => seconds(0.03), /not a whole number of updates/);
});

test('the shipped timeouts, written in seconds, are the original step counts', () => {
  const recorded = { 0.96: 3, 2.56: 8, 4.8: 15, 6.4: 20, 9.6: 30, 12.8: 40, 25.6: 80, 28.8: 90 };

  for (const [written, steps] of Object.entries(recorded)) {
    assert.equal(timeoutSteps(Number(written)), steps, written);
  }
});

test('a timeout that is not a whole number of steps is rejected', () => {
  assert.throws(() => timeoutSteps(0.5), /whole number of 16-update steps/);
});
