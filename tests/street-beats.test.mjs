import assert from 'node:assert/strict';
import test from 'node:test';
import { playFrom } from '../dist/scenarios/street-beats.js';

// A scene as playFrom reads it: the street's own list of restart points.
function sceneOf(...names) {
  return { definition: { scenery: { checkpoints: names.map((name) => ({ name })) } } };
}

const twoPoints = sceneOf('opening', 'second-encounter');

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

  Array.from(playFrom(twoPoints, 'opening', stretches(log)));

  assert.deepEqual(log, ['opening', 'second-encounter']);
  log.length = 0;

  Array.from(playFrom(twoPoints, 'second-encounter', stretches(log)));

  assert.deepEqual(log, ['second-encounter']);
});

test("the street's own list sets the order and must match the stretches", () => {
  const log = [];

  Array.from(
    playFrom(sceneOf('opening', 'second-encounter', 'final-encounter'), 'opening', {
      *'final-encounter' () {
        log.push('final');
        yield 0;
      },
      *opening () {
        log.push('opening');
        yield 0;
      },
      *'second-encounter' () {
        log.push('second');
        yield 0;
      },
    }),
  );
  assert.deepEqual(log, ['opening', 'second', 'final']);
  assert.throws(
    () => playFrom(sceneOf('opening'), 'opening', stretches([])).next(),
    /lists the checkpoints opening but has stretches for opening, second-encounter/,
  );
});

test('a checkpoint the street has no stretch for is an error, not a skip', () => {
  assert.throws(
    () => playFrom(twoPoints, 'final-encounter', stretches([])).next(),
    /no stretch for the checkpoint 'final-encounter'/,
  );
});
