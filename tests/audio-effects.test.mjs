import { withRecordedSound } from './adapters/recorded/recorded-sound.mjs';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { test } from 'node:test';
import { BrowserOutput } from '../dist/audio/browser-output.js';
import { Synthesizer } from '../dist/audio/synthesizer.js';
import { Game } from '../dist/game/game.js';
import { Track } from '../dist/audio/index.js';
import { impact } from '../dist/sounds/impact.js';
import { advanceStep, refreshed, soundsOf, startCue } from './adapters/audio-cue.mjs';

/** Play one impact on an output whose audio context hands out `samples` as the noise buffer. */
function playImpactInto(samples) {
  const output = new BrowserOutput();
  const source = { connect() {}, start() {}, stop() {} };

  output.graph = {
    context: {
      sampleRate: 48000,
      currentTime: 0,
      createBuffer: () => ({ getChannelData: () => samples }),
      createBufferSource: () => source,
    },
    toneGain: { gain: { setValueAtTime() {} } },
    outputGain: {},
  };
  output.playNoise(impact);
}

test('impact noise retains the original pulse count, low-frequency body and full-strength tail', (t) => {
  let randomIndex = 0;

  // A repeatable distribution spans the pulse lengths without a production RNG seed.
  t.mock.method(Math, 'random', () => ((randomIndex++ * 37) % 251) / 251);
  const samples = new Float32Array((48000 * impact.milliseconds) / 1000);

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

const sounds = await soundsOf('.');

for (const [index, expected] of expectedTraces.entries()) {
  test(`sound sequence ${index + 1} keeps its voice, tone and silence for 64 ticks`, () => {
    const game = withRecordedSound(new Game());

    startCue(game.audio, sounds(index + 1), undefined);
    const hash = createHash('sha256');

    for (let tick = 0; tick < 64; tick++) {
      advanceStep(game.audio);
      advanceStep(game.audio);
      const { voice, frequencyHz } = refreshed(game.audio);

      hash.update(JSON.stringify([voice, frequencyHz])).update('\n');
    }

    assert.equal(hash.digest('base64'), expected);
  });
}

test('a sound has one voice or two', () => {
  const voice = (composer) => [composer.A4(4)];

  assert.equal(new Track([voice]).voices.length, 1);
  assert.equal(new Track([voice, voice]).voices.length, 2);
  assert.throws(() => new Track([]), RangeError);
  assert.throws(() => new Track([voice, voice, voice]), /one voice or two, and this one has 3/);
});

test('both voices of a sound are heard, taking turns when both have something new', () => {
  const audio = new Synthesizer({ playTone() {}, playNoise() {}, silence() {} });
  const asked = [];

  audio.play(
    new Track([
      (composer) => [composer.A4(8, { tied: true })],
      (composer) => [composer.A5(8, { tied: true })],
    ]),
    0,
    'two notes at once',
  );

  for (let tick = 0; tick < 2; tick++) {
    advanceStep(audio);
    advanceStep(audio);
    asked.push(refreshed(audio).frequencyHz);
  }

  assert.ok(asked.every((hertz) => hertz !== null));
  assert.ok(
    Math.abs(asked[0] / asked[1] - 2) < 0.01,
    'the second voice first, an octave above the first',
  );
});

// Measured numbers: the lowest pitch that is heard, and the pitch at which a sweep folds back to the bottom.
test('the synthesizer keeps the measured pitch limits to the bit', () => {
  const hertzPerUnit = 0.061133012491096164;
  const asked = (note) => {
    const audio = new Synthesizer({ playTone() {}, playNoise() {}, silence() {} });

    audio.play(new Track([(composer) => [composer[note](4)]]), 0, 'one note');
    advanceStep(audio);
    advanceStep(audio);

    return refreshed(audio).frequencyHz;
  };

  assert.equal(768 * hertzPerUnit, 46.95015359316186);
  assert.equal(asked('FSharp1'), null, 'F# of octave 1, 758 units, is below the lowest pitch');
  assert.equal(asked('G1'), 802 * hertzPerUnit);
  assert.equal(65536 * hertzPerUnit, 4006.413106616478);
  assert.equal(asked('B7'), 506 * 2 ** 7 * hertzPerUnit);
  assert.equal(asked('C8'), (268 * 2 ** 8 - 65536) * hertzPerUnit, 'C of octave 8 folds');
});
