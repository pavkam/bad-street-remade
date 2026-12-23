import assert from 'node:assert/strict';
import test from 'node:test';
import { browserAudioSink } from '../dist/audio/browser-audio-sink.js';
import { channel } from '../dist/audio/channel.js';
import { glideTo, hold, NO_OUTPUT, play, rest, track } from '../dist/audio/index.js';
import { mixer } from '../dist/audio/mixer.js';
import { atOctave, parseNote, PITCH_RANGE, tuned, wrap } from '../dist/audio/pitch.js';
import { synthesizer } from '../dist/audio/synthesizer.js';
import { stepsFor } from '../dist/audio/time.js';
import * as waves from '../dist/audio/vibrato.js';
import { jump, streetShake, streetTheme } from '../dist/sounds/index.js';
import { expect, ok } from '../dist/utils.js';

test('ok and expect throw with the reason for a failed invariant', () => {
  for (const check of [ok, expect]) {
    check({});
    assert.throws(() => check(undefined, 'missing output'), /missing output/);
    assert.throws(() => check(false), /Assertion failed/);
  }
});

test('durations, pitches and octaves reject coercion, overflow and invalid names', () => {
  assert.throws(() => stepsFor('100'), TypeError);
  assert.throws(() => rest(Infinity), RangeError);
  assert.throws(() => hold(-1), RangeError);
  assert.throws(() => parseNote(['C4']), TypeError);
  assert.throws(() => parseNote('E16'), RangeError);
  assert.throws(() => tuned('toString', 3, 0), RangeError);
  assert.throws(() => tuned('A', 2, NaN), RangeError);
  assert.throws(() => atOctave(268, 1.5), RangeError);
  assert.throws(() => atOctave(268, 16), RangeError);
  assert.throws(() => wrap(0.5), RangeError);
  assert.equal(wrap(-1), PITCH_RANGE - 1);
  assert.equal(stepsFor(0.1), 1);
});

test('written notes validate options before a part starts playing', () => {
  assert.throws(() => play('A4', 100, null), TypeError);
  assert.throws(() => play('A4', 100, { legato: 1 }), TypeError);
  assert.throws(() => hold(100, { on: 'D16' }), RangeError);
  assert.throws(() => hold(100, { cents: '0' }), TypeError);
  assert.throws(() => glideTo('A4', 100, { overMs: '50' }), TypeError);
  assert.throws(() => glideTo('A4', 100, { wraps: Number.MAX_SAFE_INTEGER }), RangeError);

  const wave = { depth: 1, periodMs: 111 };

  for (const [invalid, expected] of [
    [{ depth: -1 }, /settings\.depth/],
    [{ depth: 1.5 }, /settings\.depth/],
    [{ periodMs: 0 }, /Vibrato period/],
    [{ periodMs: '111' }, /settings\.periodMs/],
    [{ pull: -1 }, /settings\.pull/],
    [{ stepped: 1 }, /settings\.stepped/],
    [{ begins: 'up' }, /Vibrato must begin/],
  ]) {
    assert.throws(() => play('A4', 100, { vibrato: { ...wave, ...invalid } }), expected);
  }
});

test('tracks check every part without starting generators or consuming a loop', () => {
  const part = () => [play('G2', 100)];

  assert.throws(() => track('bad'), TypeError);
  assert.throws(() => track([part, null]), TypeError);
  assert.throws(() => track(new Array(2)), TypeError);
  assert.throws(() => track([part], false), TypeError);
  assert.throws(() => track([part], { pauseMs: -1 }), RangeError);
  assert.throws(() => track([part], { entersAfterMs: '1' }), TypeError);
  let calls = 0;
  const sound = track([
    function* () {
      calls++;
      yield play('A4', 28);
      yield { ...rest(28), steps: 0 };
    },
  ]);
  const [voice] = sound.channels();

  assert.equal(calls, 0);
  voice.step();
  assert.equal(calls, 1);
  assert.throws(() => voice.step(), RangeError);
});

test('channels reject invalid part results and malformed instructions when read', () => {
  assert.throws(() => channel(42), TypeError);
  assert.throws(() => channel(() => ({})), TypeError);
  const note = play('C4', 100);

  for (const invalid of [
    null,
    { sounds: 'bad' },
    { tied: 1 },
    { steps: Infinity },
    { slide: -1 },
    { glide: { steps: note.steps + 1, wraps: 0 } },
    { settle: note.sounds },
    { vibrato: { depth: 1, halfCycleSteps: 0 } },
    { vibrato: { depth: 1, halfCycleSteps: 3, begins: 'up' } },
    { vibrato: { depth: -1, halfCycleSteps: 3 } },
  ]) {
    const voice = channel(() => [invalid && { ...note, ...invalid }]);

    assert.throws(
      () => voice.step(),
      /instruction|slide|glide|hold|vibrato|settings\.(depth|halfCycleSteps)/i,
    );
  }
});

test('vibrato validation is private and a sustained note is checked only when it starts', () => {
  assert.equal('validateVibrato' in waves, false);
  let reads = 0;
  let directionReads = 0;
  const note = play('C4', 1000, { vibrato: { depth: 4, periodMs: 111 } });
  const voice = channel(() => [
    {
      ...note,
      vibrato: {
        ...note.vibrato,
        get begins() {
          directionReads++;

          return 'rising';
        },
      },
      get cents() {
        reads++;

        return note.cents;
      },
    },
  ]);

  voice.step();
  const initialReads = [reads, directionReads];

  assert.ok(reads > 0 && directionReads > 0);

  for (let step = 1; step < note.steps; step++) {
    voice.step();
  }

  assert.deepEqual([reads, directionReads], initialReads);
});

test('vibrato validates its pitch and settings before advancing', () => {
  const wave = waves.vibrato();
  const settings = { depth: 4, halfCycleSteps: 3 };

  assert.throws(() => wave.step(settings), /pitch/);
  assert.throws(() => wave.follow(-1, settings), RangeError);
  assert.throws(() => wave.swingAround(440, { ...settings, halfCycleSteps: 0 }), RangeError);
  wave.follow(440, settings);
  assert.throws(() => wave.step({ ...settings, depth: NaN }), RangeError);
  assert.throws(() => wave.step({ ...settings, halfCycleSteps: 0 }), RangeError);
  assert.throws(() => wave.follow(880, { ...settings, stepped: 1 }), TypeError);
  assert.equal(wave.pitch, 440);
  wave.step(settings);
  assert.equal(wave.pitch, 444);
});

test('a rejected mix leaves the earlier channels and pitch history untouched', () => {
  const mix = mixer();
  const first = { playing: true, heard: { pitch: 7680, struck: true } };

  mix.next([first]);
  assert.throws(
    () => mix.next([first, { playing: true, heard: { pitch: NaN, struck: true } }]),
    RangeError,
  );
  assert.throws(() => mix.next([first, undefined]), TypeError);
  assert.equal(first.heard.struck, true);
  assert.deepEqual(mix.next([first]), [7680]);
});

test('invalid playback requests leave the music and the effects as they were', () => {
  assert.throws(() => synthesizer({}), TypeError);
  const played = [];
  const audio = synthesizer({ ...NO_OUTPUT, play: (cue) => played.push(cue) });

  audio.enqueue(streetTheme);
  assert.throws(() => audio.enqueue(streetTheme, 'slow'), TypeError);

  for (const rate of [0, -1, 2, NaN, Infinity, Number.MIN_VALUE]) {
    assert.throws(() => audio.enqueue(streetTheme, rate), RangeError);
  }

  assert.throws(() => audio.timer(NaN), RangeError);
  assert.throws(() => audio.timer(0)(Infinity), RangeError);
  assert.throws(() => audio.enqueue({ ...streetTheme, pauseSteps: -1 }), RangeError);
  assert.throws(() => audio.enqueue({ ...streetTheme, channels: () => [] }), TypeError);
  audio.playMusic();
  assert.ok(audio.musicPlaying);
  audio.play(jump, 'jump');

  for (const bad of [
    { name: undefined },
    { name: '' },
    { priority: '2' },
    { duckDb: undefined },
    { loop: 1 },
    { samples: [0] },
  ]) {
    assert.throws(() => audio.play({ ...jump, ...bad }, 'bad cue'), TypeError);
  }

  assert.throws(() => audio.play({ ...jump, duckDb: -1 }, 'bad cue'), RangeError);
  assert.throws(() => audio.play({ ...jump, priority: -1 }, 'bad cue'), RangeError);
  assert.throws(() => audio.play(streetTheme, 'the music is no cue'), TypeError);
  assert.throws(() => audio.play(jump, 4), TypeError);
  assert.throws(() => audio.play(jump, '  '), TypeError);
  assert.throws(() => audio.stop(null), TypeError);
  assert.deepEqual(played, [jump]);
});

test('sinks validate frequencies before activation and allow silent slots', () => {
  for (const sink of [NO_OUTPUT, browserAudioSink()]) {
    sink.playTones([0, 440]);
    assert.throws(() => sink.playTones(null), TypeError);
    assert.throws(() => sink.playTones([440, '330']), TypeError);
    assert.throws(() => sink.playTones([440, -1]), RangeError);
    assert.throws(() => sink.playTones([Infinity]), RangeError);
  }
});

test('malformed noise never reaches the sink, even without browser audio', () => {
  const audio = synthesizer({
    ...NO_OUTPUT,
    playNoise: () => assert.fail('invalid noise reached the sink'),
  });

  for (const target of [audio, NO_OUTPUT, browserAudioSink()]) {
    for (const invalid of [
      { milliseconds: 0 },
      { pulses: 1.5 },
      { pulses: 0 },
      { shortestPulseMilliseconds: 0 },
      { longestPulseMilliseconds: 0.01 },
      { milliseconds: NaN },
    ]) {
      assert.throws(() => target.playNoise({ ...streetShake, ...invalid }), RangeError);
    }
  }
});
