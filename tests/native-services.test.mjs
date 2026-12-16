import { refreshed } from './adapters/speaker-refresh.mjs';
import { SpawnPreset } from '../dist/game/entities/spawn-presets.js';
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { GameComponents } from '../dist/game/components.js';
import { randomInteger } from '../dist/game/random.js';
import { waitNominalSecondsOrKey, waitTimerTickChanges } from '../dist/game/clock.js';
import { GameParameters } from '../dist/game/parameters.js';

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
  const game = new GameComponents((bound) => {
    bounds.push(bound);

    return bound - 1;
  });

  assert.equal(game.randomInteger(7), 6);
  assert.deepEqual(bounds, [7]);
});

test('native timing uses full monotonic ticks, handles pauses and accepts zero waits', async () => {
  const game = new GameComponents();
  let tick = 65536;
  let waits = 0;
  const clock = {
    readTick: () => tick,
    async waitForNextTick(previous) {
      assert.equal(previous, tick);
      waits++;

      return ++tick;
    },
  };

  assert.equal(await waitTimerTickChanges(clock, 0), 65536);
  assert.equal(waits, 0);
  assert.equal(await waitTimerTickChanges(clock, 2), 65538);
  game.timing.lastClockTick = tick;
  assert.equal((await game.timing.paceGameFrame(clock)).waited, true);
  assert.equal(game.timing.gameFrameCounter, 1);
  tick += 100000;
  const paused = await game.timing.paceGameFrame(clock);

  assert.equal(paused.elapsed, 1, 'a suspended tab does not accumulate a huge backlog');
  game.timing.elapsedTickAccumulator = 40;
  assert.equal((await game.timing.paceGameFrame(clock)).reset, true);
  assert.deepEqual(await waitNominalSecondsOrKey(clock, 0, () => 'c'), {
    key: undefined,
    remaining: 0,
  });
  assert.deepEqual(await waitNominalSecondsOrKey(clock, 1, () => '\r'), {
    key: '\r',
    remaining: 18,
  });
});

test('the speaker is asked for frequencies, cycles pending voices and silences an empty mix', () => {
  const game = new GameComponents();
  const events = [];
  const speaker = {
    playTone: (frequency) => events.push(['tone', frequency]),
    playNoise: (duration) => events.push(['noise', duration]),
    silence: () => events.push(['silence']),
  };

  assert.deepEqual(refreshed(game.audio, speaker), {
    voice: null,
    frequencyHz: null,
  });
  const voice = game.audio.signals.arpeggio;

  Object.assign(voice, { frequencyHz: 469.50153593161855, triggered: true });
  assert.deepEqual(refreshed(game.audio, speaker), {
    voice: 'arpeggio',
    frequencyHz: 469.50153593161855,
  });
  assert.equal(voice.triggered, true, 'a pitch change must not consume the held trigger');
  game.audio.refreshSpeaker(speaker);
  assert.equal(voice.triggered, false, 'the stable pitch consumes its trigger on a later refresh');
  Object.assign(game.audio.signals.melody, {
    frequencyHz: 524.2767151236407,
    triggered: true,
  });
  assert.deepEqual(refreshed(game.audio, speaker), {
    voice: 'melody',
    frequencyHz: 524.2767151236407,
  });
  game.audio.soundEnabled = false;
  assert.equal(game.audio.playNoiseBurst(speaker), 0);
  game.audio.soundEnabled = true;
  assert.equal(game.audio.playNoiseBurst(speaker), GameParameters.audio.impact.milliseconds);
  assert.deepEqual(events.at(-1), ['noise', GameParameters.audio.impact.milliseconds]);
});

test('a released tone refreshes on a band crossing and again as its pitch settles', () => {
  const game = new GameComponents();
  const speaker = { playTone() {}, silence() {} };
  const signal = game.audio.signals.arpeggio;
  const tick = () => refreshed(game.audio, speaker).frequencyHz;
  // Two adjacent measured frequencies on opposite sides of a refresh boundary.
  const bandEdgeHz = 135 * 15.650051197720618;
  const previousHz = 34559 * 0.061133012491096164;

  signal.frequencyHz = previousHz;
  assert.deepEqual([tick(), tick(), tick()], [previousHz, previousHz, null]);
  signal.frequencyHz = bandEdgeHz;
  assert.deepEqual([tick(), tick(), tick()], [bandEdgeHz, bandEdgeHz, null]);
});

test('recovery owns a position and positive countdown rather than split bytes', () => {
  const game = new GameComponents();

  game.entityAssets.resetEntityPool();
  assert.equal(
    game.entityAssets.initializeEntityFromDescriptor(
      game.entities.slot(0),
      SpawnPreset.SpeechBubble,
    ) === 'spawned',
    true,
  );
  const actor = game.entities.items[0];

  actor.x = 400;
  const effect = game.actors.get(0);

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
