import { offeredByVoices, refreshed } from './adapters/audio-cue.mjs';
import { SpawnPreset } from './adapters/recorded/kind-numbers.mjs';
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { Game } from '../dist/game/game.js';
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
  const game = new Game({
    randomInteger: (bound) => {
      bounds.push(bound);

      return bound - 1;
    },
  });

  assert.equal(game.randomInteger(7), 6);
  assert.deepEqual(bounds, [7]);
});

test('the output is asked for frequencies, cycles pending voices and silences an empty mix', () => {
  const { audio } = new Game();
  const [first, , third] = offeredByVoices(audio);

  assert.deepEqual(refreshed(audio), { voice: null, frequencyHz: null });
  Object.assign(first, { pitch: 7680, struck: true });
  assert.deepEqual(refreshed(audio), { voice: 0, frequencyHz: 469.50153593161855 });
  assert.equal(first.struck, true, 'a pitch change must not consume the struck note');
  refreshed(audio);
  assert.equal(first.struck, false, 'the stable pitch consumes it on a later refresh');
  Object.assign(third, { pitch: 8576, struck: true });
  assert.deepEqual(refreshed(audio), { voice: 2, frequencyHz: 524.2767151236407 });
});

test('a released tone refreshes on a coarse step and again as its pitch settles', () => {
  const { audio } = new Game();
  const [first] = offeredByVoices(audio);
  const tick = () => refreshed(audio).frequencyHz;
  // Two adjacent measured frequencies on opposite sides of a refresh boundary.
  const bandEdgeHz = 135 * 15.650051197720618;
  const previousHz = 34559 * 0.061133012491096164;

  first.pitch = 34559;
  assert.deepEqual([tick(), tick(), tick()], [previousHz, previousHz, null]);
  first.pitch = 34560;
  assert.deepEqual([tick(), tick(), tick()], [bandEdgeHz, bandEdgeHz, null]);
});

test('recovery owns a position and positive countdown rather than split bytes', () => {
  const game = new Game();

  game.playfield.spawner.clearSlots();
  assert.equal(
    game.playfield.spawner.spawn(game.slots.at(0), game.cast.spawns[SpawnPreset.Motorcyclist]) ===
      'spawned',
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
