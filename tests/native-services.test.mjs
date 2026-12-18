import { mixer } from '../dist/audio/mixer.js';
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { game as createGame } from '../dist/game/game.js';
import { randomInteger } from '../dist/utils.js';

test('native randomness uses Math.random and supports deliberate injection', (t) => {
  const random = t.mock.method(Math, 'random', () => 0);

  for (const bound of [1, 3, 16, 255, 100000]) {
    random.mock.mockImplementation(() => 0);
    assert.equal(randomInteger(bound), 0);
    random.mock.mockImplementation(() => 1 - Number.EPSILON);
    assert.equal(randomInteger(bound), bound - 1);
  }

  for (const invalid of [0, -1, 1.5, NaN, Infinity]) {
    assert.throws(() => randomInteger(invalid), RangeError);
  }

  const bounds = [];
  const game = createGame({
    randomInteger: (bound) => {
      bounds.push(bound);

      return bound - 1;
    },
  });

  assert.equal(game.randomInteger(7), 6);
  assert.deepEqual(bounds, [7]);
});

test('each part settles its pitch and consumes its own attack independently', () => {
  const mix = mixer();
  const first = { pitch: 7680, struck: true };
  const third = { pitch: 8576, struck: true };
  const parts = [first, { pitch: 0, struck: false }, third].map((heard) => ({
    heard,
    playing: true,
  }));

  assert.deepEqual(mix.next([]), []);
  assert.deepEqual(mix.next(parts), [7680, 0, 8576]);
  assert.equal(first.struck, true, 'a pitch change must not consume the struck note');
  assert.deepEqual(mix.next(parts), [7680, 0, 8576]);
  assert.equal(first.struck, false);
  assert.equal(third.struck, true);
  assert.deepEqual(mix.next(parts), [0, 0, 8576]);
  assert.equal(third.struck, false);
});

test('a released tone refreshes on a coarse step and again as its pitch settles', () => {
  const mix = mixer();
  const heard = { pitch: 34559, struck: false };
  const tick = () => mix.next([{ playing: true, heard }])[0];

  assert.deepEqual([tick(), tick(), tick()], [34559, 34559, 0]);
  heard.pitch = 34560;
  assert.deepEqual([tick(), tick(), tick()], [34560, 34560, 0]);
});

test('recovery owns a position and positive countdown rather than split bytes', () => {
  const game = createGame();

  game.playfield.spawner.clearSlots();
  assert.equal(
    game.playfield.spawner.spawn(game.slots.at(0), game.cast.spawns['motorcyclist']) === 'spawned',
    true,
  );
  const actor = game.slots.items[0];

  actor.x = 400;
  const effect = game.units.get(0);

  effect.beginRecovery();
  assert.deepEqual(game.cast.shared.recovery, { x: 400, ticksRemaining: 31 });
  actor.x = 10;
  assert.deepEqual(effect.advanceRecovery(), { ticksRemaining: 30, finished: false });
  assert.equal(actor.x, 400);
  effect.restartRecoveryCountdown();

  for (let tick = 0; tick < 10; tick++) {
    assert.equal(effect.advanceRecovery().finished, false);
  }

  assert.equal(effect.advanceRecovery().finished, true);
  assert.equal(effect.advanceRecovery().finished, true);
});
