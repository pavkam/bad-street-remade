import { refreshed } from './adapters/speaker-refresh.mjs';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { test } from 'node:test';
import { IMPACT_NOISE, WebAudioSpeaker } from '../dist/audio/speaker.js';
import { GameComponents } from '../dist/game.js';
import { recordedVoice, startCue } from './adapters/audio-cue.mjs';

/** Play one impact on a speaker whose audio context hands out `samples` as the noise buffer. */
function playImpactInto(samples) {
  const speaker = new WebAudioSpeaker();
  const source = { connect() {}, start() {}, stop() {} };

  speaker.graph = {
    context: {
      sampleRate: 48000,
      currentTime: 0,
      createBuffer: () => ({ getChannelData: () => samples }),
      createBufferSource: () => source,
    },
    toneGain: { gain: { setValueAtTime() {} } },
    outputGain: {},
  };
  speaker.playNoise(IMPACT_NOISE.milliseconds);
}

test('impact noise retains the original pulse count, low-frequency body and full-strength tail', (t) => {
  let randomIndex = 0;

  // A repeatable distribution spans the pulse lengths without a production RNG seed.
  t.mock.method(Math, 'random', () => ((randomIndex++ * 37) % 251) / 251);
  const samples = new Float32Array((48000 * IMPACT_NOISE.milliseconds) / 1000);

  playImpactInto(samples);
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

// Each 64-tick trace was recorded while the archived mixer comparison checked the original
// voice, silence boundaries and pitch at every tick. Native pitch uses linear hertz.
const expectedTraces = [
  'iWnoMbaw2gCKtvXjQY0rIeyguEsM1DVbkz04DQ5uT0s=', // sequence 1
  's1lfwkiGJmaGZkfzmV/+wmUsvD0b9gh73NKvkgU+FYQ=', // sequence 2
  'f9svJ6fjSdgWLN30bNAO+iL2hEt1P54jforeBaJ/8+A=', // sequence 3
  '1Y/RA3x9PrxqJwqZhJWGjMFPBR0D40Fr3fO/RYCTDSk=', // sequence 4
  'nZvv9A7TUMkC9uoFMBagQxsiaSLLFMTn9d7A+nkASxI=', // sequence 5
  'BVmsK/SddHRW7Vwg+930Jrnscfx8OhTHCun2YmOmpi8=', // sequence 6
  'PECKdtR67UsX+QCMNi2YQPZo9gL65YMpfn2UrNkgVmQ=', // sequence 7
  'ZP7q5LvT6N8JB3zsjxRQLxxr//EA+uRocxtIYrPOcn0=', // sequence 8
  'ueFugKVqCpXrF9DTs0FpWU2NJicrZ4DHIbZkVUy5EXo=', // sequence 9
  'BMagU7qk0FFlUXOAHMJFw1Vx4f1xpuW2srY5TJwyqgA=', // sequence 10
  'q2qdIzWQdc5xo9RvJjSJSnFsQUkJ5ujMcu2mqzf/exY=', // sequence 11
  '66aWJb8IusMwSgFiGv1LYCbfqNJ2qeD2gjx4cCHLMCM=', // sequence 12
  '6xcikwsg86P3VdR5vyY3Ap0sSSYXWUglKeNBLOzxqQg=', // sequence 13
  'cRgJ7/JfJY+PWbn/3KqS7nVle9OxEEBzlGcUIbboodI=', // sequence 14
  '52dzgTzDAq5QoTAHXpPJ9q5bW+FWw3dpIyacFOntMJM=', // sequence 15
  'ZdAM5tvRcDJvnI/HeF+ldAqktd3dDO7OLMWtd0o1n0U=', // sequence 16
  '/+8EICSA55BFNP2pUabgK/uJmHuM0GFSkfmjKAmx26o=', // sequence 17
  'TsStblkvVLuJxhpDhoXWX6MsVQt3hhRZWMsHdvGfwso=', // sequence 18
  'Z5LxOvG1RFoWRDTpke/NRE2UyDDgbvFxwIL0LHx1v+w=', // sequence 19
  'K86v7L+dIflUHYplSVEeJrxqc5bJ8ud+gHOMUSOoPqs=', // sequence 20
  '2nH+l8NNbDtUHH8LO7QfOObq5NluwD4JT4oqSqzICU4=', // sequence 21
  'eCbzfVf8P0tJ/Oo6u0FBbI8rx3dqEQDhN3QK5WuBspA=', // sequence 22
  '1EnxBBdSaRi1pGAy7auEeDLRhBK+Zxb6McDk/QFqmTI=', // sequence 23
];

for (const [index, expected] of expectedTraces.entries()) {
  test(`sound sequence ${index + 1} keeps its voice, tone and silence for 64 ticks`, () => {
    const game = new GameComponents();

    startCue(game.audio, index + 1, 0);
    const hash = createHash('sha256');

    for (let tick = 0; tick < 64; tick++) {
      game.audio.advanceStep();
      game.audio.advanceStep();
      const { voice, frequencyHz } = refreshed(game.audio, {
        playTone() {},
        playNoise() {},
        silence() {},
      });

      hash.update(JSON.stringify([recordedVoice(voice), frequencyHz])).update('\n');
    }

    assert.equal(hash.digest('base64'), expected);
  });
}

// The floor and the sweep period were measured numbers; they are exact multiples of the band.
test('the speaker keeps the measured pitch numbers to the bit', () => {
  assert.equal(WebAudioSpeaker.pitchBandHz, 15.650051197720618);
  assert.equal(WebAudioSpeaker.audibleFloorHz, 46.95015359316186);
  assert.equal(256 * WebAudioSpeaker.pitchBandHz, 4006.413106616478);
});
