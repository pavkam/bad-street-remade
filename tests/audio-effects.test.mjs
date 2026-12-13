import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { installNativeRoutines, NativeRuntime } from '../.analysis/abi-reference/dist/index.js';
import { fillImpactNoise } from '../dist/game/audio/impact-noise.js';
import { NOISE_BURST_MILLISECONDS } from '../dist/game/audio/tuning.js';
import { GameComponents } from './native-fixture.mjs';

test('impact noise retains the original pulse count, low-frequency body and full-strength tail', (t) => {
  let randomIndex = 0;

  // A repeatable distribution spans the pulse lengths without a production RNG seed.
  t.mock.method(Math, 'random', () => ((randomIndex++ * 37) % 251) / 251);
  const samples = new Float32Array((48000 * NOISE_BURST_MILLISECONDS) / 1000);

  fillImpactNoise(samples);
  let transitions = 0;

  for (let index = 1; index < samples.length; index++) {
    if (samples[index] !== samples[index - 1]) {
      transitions++;
    }
  }

  assert.equal(samples.length / 48000, 0.08, '80 ms body, calibrated to original burst traces');
  assert.equal(transitions, 149, '75 complete pulses rather than a new random value per sample');
  const roughness = transitions / samples.length;

  assert.ok(roughness < 0.05, 'adjacent samples stay correlated instead of producing white hiss');
  assert.ok(
    samples.every((sample) => Math.abs(sample) === 1),
    'no premature fade of the impact',
  );
});

test('all 23 soundtrack sequences retain original voice choices and audible tone lengths', () => {
  const executable = new Uint8Array(readFileSync('game/badstr.exe'));
  const returned = Symbol('returned');
  let gate = 0;
  let divisor = 0;
  let low;
  let frequency;
  const reference = new NativeRuntime(executable, {
    interrupt() {
      throw Error('Unexpected audio interrupt');
    },
    readPort: () => gate,
    writePort(port, _width, value) {
      if (port === 0x42) {
        if (low === undefined) {
          low = value;
        } else {
          divisor = low + value * 256;
          low = undefined;
        }
      }

      if (port === 0x61) {
        gate = value;
        frequency = (gate & 3) === 3 ? 1193181.6666666667 / (divisor || 65536) : null;
      }
    },
    externalContinuation() {
      throw returned;
    },
  });

  installNativeRoutines(reference);

  function run(point) {
    reference.registers.assign({
      ax: 0,
      bx: 0,
      cx: 0,
      dx: 0,
      si: 0,
      di: 0,
      bp: 0,
      cs: 0x1000,
      ds: 0x1000,
      es: 0x1000,
      ss: 0x2000,
      sp: 0x8000,
      ip: point,
    });
    reference.flags.value = 0x202;
    reference.push(0xffff);

    assert.throws(
      () => reference.run(100000),
      (error) => error === returned,
    );
    assert.equal(reference.registers.ip, 0xffff);
  }

  for (let sequence = 1; sequence <= 23; sequence++) {
    const game = new GameComponents();

    game.audio.soundSequence = sequence;
    game.audio.initializedSoundSequence = 0;
    reference.memory.bytes.set(game.resources.original.bytes, 0x10000);
    gate = 0;
    divisor = 0;
    low = undefined;

    for (let tick = 0; tick < 64; tick++) {
      run(0x64c1);
      run(0x64c1);
      run(0x8dd6);
      game.audio.advanceSoundSequencer();
      game.audio.advanceSoundSequencer();
      const actual = game.speaker.mixVirtualVoicesToSpeaker({
        playTone() {},
        playNoise() {},
        silence() {},
      });
      const label = `sequence ${sequence}, tick ${tick}`;

      if (frequency === null) {
        assert.equal(actual.frequencyHz, null, `${label}: same silence boundary`);
        continue;
      }

      assert.equal(actual.voice, reference.memory.read8(0x1000, 0x8d6e), `${label}: voice`);
      assert.notEqual(actual.frequencyHz, null, `${label}: missing tone tail`);
      // Native hertz deliberately omit the old integer-divider rounding (<0.4%).
      assert.ok(Math.abs(actual.frequencyHz - frequency) < frequency * 0.004, `${label}: pitch`);
    }
  }
});
