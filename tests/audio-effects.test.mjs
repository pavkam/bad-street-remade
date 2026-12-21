import { INNER_VOICES } from './audio-cues/inner-voices.mjs';
import { archivedComposer } from './audio-cues/archived-composer.mjs';
import { selectorOfCue } from './adapters/recorded/cue-numbers.mjs';
import { withRecordedSound, withSingleSpeaker } from './adapters/recorded/recorded-sound.mjs';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { test } from 'node:test';
import { channel } from '../dist/audio/channel.js';
import { jump } from './audio-cues/retired-cues/index.mjs';
import { synthesizer } from '../dist/audio/synthesizer.js';
import { game as createGame } from '../dist/game/game.js';
import { glideTo, NO_OUTPUT, play, rest, track } from '../dist/audio/index.js';
import { advanceStep, refreshed, soundsOf, startCue } from './adapters/audio-cue.mjs';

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
    const game = withRecordedSound(createGame());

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

for (const [name, original] of Object.entries(INNER_VOICES)) {
  test(`${name} plays the restored part as written`, () => {
    const sound = sounds(selectorOfCue(name));
    const live = channel(sound.parts[1]);
    const archived = channel(() => original(archivedComposer()));
    let heard = false;
    const audio = synthesizer({
      ...NO_OUTPUT,
      playTones(frequencies) {
        heard ||= frequencies[1] > 0;
      },
    });

    audio.play(sound, 1, name);

    for (let step = 0; step < (name === 'street-theme' ? 3072 : 180); step++) {
      live.step();
      archived.step();
      assert.equal(live.playing, archived.playing, `step ${step}`);
      assert.deepEqual(live.heard, archived.heard, `step ${step}`);

      if (step % 2 === 0) {
        audio.tick();
      }
    }

    assert.ok(heard, 'the restored part reached the speaker');
  });
}

test('each call to track.channels starts independent parts at the beginning', () => {
  const first = jump.channels();
  const second = jump.channels();

  assert.equal(first.length, jump.parts.length);
  assert.equal(second.length, first.length);

  for (const [index, part] of first.entries()) {
    part.step();
    part.step();
    assert.equal(second[index].pitch, 0);
    second[index].step();
    assert.notEqual(second[index].pitch, part.pitch);
  }
});

test('a track accepts any positive number of simultaneous parts', () => {
  const parts = Array.from({ length: 32 }, (_, i) => () => [play('A4', 111, { cents: i })]);
  const requests = [];
  const audio = synthesizer({ ...NO_OUTPUT, playTones: (tones) => requests.push(tones) });

  assert.throws(() => track([]), RangeError);
  audio.play(track(parts), 0, 'chord');
  audio.tick();
  assert.equal(new Set(requests[0]).size, 32);
  assert.ok(requests[0].every((hz) => hz > 0));
});

test('rests and shorter parts leave silent slots until the last part finishes', () => {
  const requests = [];
  const audio = synthesizer({
    ...NO_OUTPUT,
    playTones: (tones) => requests.push(tones),
    silence: () => requests.push([]),
  });
  const chord = track([
    () => [play('A4', 28)],
    () => [rest(56), play('A4', 83, { legato: true })],
    () => [play('A5', 139, { legato: true })],
    () => [play('C1', 28)],
  ]);

  audio.play(chord, 0, 'chord');
  audio.tick();
  const [[note, , octave, low]] = requests;

  assert.ok(low > 0 && low < 47);
  assert.equal(octave, note * 2);
  assert.deepEqual(requests[0], [note, 0, octave, low]);
  audio.tick();
  audio.tick();
  assert.equal(audio.playing, chord);
  assert.deepEqual(requests.slice(1), [
    [0, note, octave, 0],
    [0, note, octave, 0],
  ]);
  audio.tick();
  assert.equal(audio.playing, undefined);
  assert.deepEqual(requests[3], []);
});

// Measured numbers: the lowest pitch that is heard, and the pitch at which a sweep folds back to the bottom.
test('the recorded speaker keeps the measured pitch limits to the bit', () => {
  const hertzPerUnit = 0.061133012491096164;
  const asked = (note) => {
    const audio = synthesizer(NO_OUTPUT);

    withSingleSpeaker({ audio });
    audio.play(track([() => [play(note, 111)]]), 0, 'one note');
    advanceStep(audio);
    advanceStep(audio);

    return refreshed(audio).frequencyHz;
  };

  assert.equal(768 * hertzPerUnit, 46.95015359316186);
  assert.equal(asked('F#1'), null, 'F# of octave 1, 758 units, is below the lowest pitch');
  assert.equal(asked('G1'), 802 * hertzPerUnit);
  assert.equal(65536 * hertzPerUnit, 4006.413106616478);
  assert.equal(asked('B7'), 506 * 2 ** 7 * hertzPerUnit);
  assert.equal(asked('C8'), (268 * 2 ** 8 - 65536) * hertzPerUnit, 'C of octave 8 folds');
});

test('the jump climbs from D2 to 34 cents below E3 in one second', () => {
  const parts = jump.channels();
  const [melody, harmony, bass] = parts;

  for (let step = 0; step <= 36; step++) {
    for (const part of parts) {
      part.step();
      assert.equal(part.playing, true);
    }

    assert.equal(melody.pitch, 1204 + 40 * step);
    assert.equal(harmony.pitch, 9632 + 192 * step);
    assert.equal(bass.pitch, step === 0 ? 602 : 1604);
    assert.equal(melody.struck, step < 36);
  }

  assert.equal(melody.pitch, 2644);

  for (const part of parts) {
    part.step();
    assert.equal(part.playing, false);
  }
});

test('each instruction owns its duration and modulation', () => {
  const first = play('C#4', 20, { vibrato: { depth: 10, periodMs: 111 } });

  assert.equal(first.steps, 1);
  assert.equal(first.vibrato.halfCycleSteps, 2);
  assert.equal(glideTo('A4', 1000).vibrato, undefined);
  assert.equal(rest(500).steps, 18);
  assert.throws(() => play('H4', 100), RangeError);
  assert.throws(() => play('C4', 0), RangeError);
  assert.throws(() => rest(NaN), RangeError);
  assert.throws(() => glideTo('C4', 100, { overMs: 120 }), RangeError);
});

test('a glide rounds its path without losing its endpoint and can arrive early', () => {
  const part = channel(() => [play('G3', 28), glideTo('A3', 250, { overMs: 167 })]);

  part.step();
  assert.equal(part.pitch, 3208);

  // 167 ms falls just after step six. The remaining steps stay on A3.
  for (const pitch of [3275, 3341, 3408, 3474, 3541, 3607, 3608, 3608, 3608]) {
    part.step();
    assert.equal(part.pitch, pitch);
  }
});
