import assert from 'node:assert/strict';
import test from 'node:test';
import { playFrom } from '../dist/scenarios/street-beats.js';

function stretches(log) {
  return Object.fromEntries(
    ['opening', 'second-encounter'].map((name) => [
      name,
      function* () {
        log.push(name);
        yield 0;
      },
    ]),
  );
}

test('a street plays from its entry onwards, in checkpoint order', () => {
  const log = [];

  Array.from(playFrom({}, 'opening', stretches(log)));

  assert.deepEqual(log, ['opening', 'second-encounter']);
  log.length = 0;

  Array.from(playFrom({}, 'second-encounter', stretches(log)));

  assert.deepEqual(log, ['second-encounter']);
});

test('a checkpoint the street has no stretch for is an error, not a skip', () => {
  assert.throws(
    () => playFrom({}, 'final-encounter', stretches([])).next(),
    /no stretch for the checkpoint 'final-encounter'/,
  );
});
