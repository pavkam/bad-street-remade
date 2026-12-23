import assert from 'node:assert/strict';
import { test } from 'node:test';
import { channel } from '../dist/audio/channel.js';
import { glideTo, NO_OUTPUT, play, rest, track } from '../dist/audio/index.js';
import { tonesOf } from '../dist/audio/performance.js';
import { synthesizer } from '../dist/audio/synthesizer.js';
import { jump } from './adapters/pitched-scores.mjs';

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

/** What a track asks of the speaker as the music, a list of pitches for each tick. */
function music(score, ticks) {
  const requests = [];
  const audio = synthesizer({
    ...NO_OUTPUT,
    playTones: (tones) => requests.push(tones),
    silence: () => requests.push([]),
  });

  audio.enqueue(score);
  audio.playMusic();

  for (let tick = 0; tick < ticks; tick++) {
    audio.tick();
  }

  return requests;
}

test('a track accepts any positive number of simultaneous parts', () => {
  const parts = Array.from({ length: 32 }, (_, i) => () => [play('A4', 111, { cents: i })]);
  const [tones] = music(track(parts), 1);

  assert.throws(() => track([]), RangeError);
  assert.equal(new Set(tones).size, 32);
  assert.ok(tones.every((hz) => hz > 0));
});

test('rests and shorter parts leave silent slots until the last part finishes', () => {
  const chord = track([
    () => [play('A4', 28)],
    () => [rest(56), play('A4', 83, { legato: true })],
    () => [play('A5', 139, { legato: true })],
    () => [play('C1', 28)],
  ]);
  // The music takes two steps on its first tick; an effect opens with the first step alone.
  const requests = tonesOf(chord, { waves: Array(4).fill('square') });
  const [[note, , octave, low]] = requests;

  assert.ok(low > 0 && low < 47);
  assert.equal(octave, note * 2);
  assert.deepEqual(requests, [
    [note, 0, octave, low],
    [0, note, octave, 0],
    [0, note, octave, 0],
  ]);
  assert.deepEqual(music(chord, 4).at(-1), []);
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
