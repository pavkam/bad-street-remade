import { SpawnPreset } from '../dist/game/entities/spawn_presets.js';
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { GameComponents } from '../dist/game/components.js';
import { randomInteger } from '../dist/game/random.js';
import { waitNominalSecondsOrKey, waitTimerTickChanges } from '../dist/game/clock.js';
import { frequencyForPitch, NOISE_BURST_MILLISECONDS } from '../dist/game/audio/tuning.js';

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
  const game = new GameComponents(undefined, (bound) => {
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

test('the mixer requests frequencies, cycles pending voices and silences an empty mix', () => {
  const game = new GameComponents();
  const events = [];
  const speaker = {
    playTone: (frequency) => events.push(['tone', frequency]),
    playNoise: (duration) => events.push(['noise', duration]),
    silence: () => events.push(['silence']),
  };

  game.audio.voices.forEach((voice) => {
    voice.countdown = 0;
  });
  game.audio.synthVoices.forEach((voice) => {
    voice.pitch = 0;
  });
  assert.deepEqual(game.speaker.mixVirtualVoicesToSpeaker(speaker), {
    voice: null,
    frequencyHz: null,
  });
  const voice = game.audio.synthVoices[0];

  Object.assign(voice, { pitch: 7680, control: 1, volume: 15 });
  assert.deepEqual(game.speaker.mixVirtualVoicesToSpeaker(speaker), {
    voice: 0,
    frequencyHz: frequencyForPitch(7680),
  });
  assert.equal(voice.control, 1, 'a pitch change must not consume the held trigger');
  game.speaker.mixVirtualVoicesToSpeaker(speaker);
  assert.equal(voice.control, 0, 'the stable pitch consumes its trigger on a later refresh');
  Object.assign(game.audio.voices[1], { countdown: 2, frequencyHz: 880 });
  assert.deepEqual(game.speaker.mixVirtualVoicesToSpeaker(speaker), { voice: 1, frequencyHz: 880 });
  assert.equal(game.audio.voices[1].countdown, 1);
  game.audio.soundEnabled = 0;
  assert.equal(game.speaker.playNoiseBurst(speaker), 0);
  game.audio.soundEnabled = 1;
  assert.equal(game.speaker.playNoiseBurst(speaker), NOISE_BURST_MILLISECONDS);
  assert.deepEqual(events.at(-1), ['noise', NOISE_BURST_MILLISECONDS]);
});

test('recovery owns a position and positive countdown rather than split bytes', () => {
  const game = new GameComponents();

  game.entityAssets.resetEntityPool();
  assert.equal(
    game.entityAssets.initializeEntityFromDescriptor(0, SpawnPreset.SpeechBubble).initialized,
    true,
  );
  const actor = game.entities.items[0];

  actor.x = 400;
  const effect = game.actors.get(0);

  effect.beginRecovery();
  assert.deepEqual(game.entities.recovery, { x: 400, ticksRemaining: 31 });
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
