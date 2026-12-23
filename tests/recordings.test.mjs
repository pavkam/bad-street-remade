import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import test from 'node:test';
import recordings from '../dist/compiled-sounds.js';
import { readRecording, RECORDING_RATE } from '../dist/audio/recording.js';
import { fightCloud } from '../dist/sounds/index.js';
import * as sounds from '../dist/sounds/index.js';

// The effects are files (assets/sounds), made by tools/audio/bake.mjs and carried inside the page. Whether
// they are what their scores give is checked by tests/tools/bake.test.mjs.

const cues = Object.values(sounds)
  .map((sound) => sound.cue ?? sound)
  .filter((sound) => sound !== sounds.streetTheme);

test('the page carries the recording of every cue and nothing else', () => {
  const names = cues.map(({ name }) => name).sort();
  const files = readdirSync('assets/sounds').filter((file) => file.endsWith('.wav'));

  assert.deepEqual(Object.keys(recordings).sort(), names);
  assert.deepEqual(files.map((file) => file.slice(0, -4)).sort(), names);

  for (const [name, base64] of Object.entries(recordings)) {
    assert.equal(base64, readFileSync(`assets/sounds/${name}.wav`).toString('base64'), name);
  }
});

test('every recording starts and ends in silence and stays short of full scale', () => {
  for (const [name, base64] of Object.entries(recordings)) {
    const samples = readRecording(base64);
    const peak = samples.reduce((most, value) => Math.max(most, Math.abs(value)), 0);

    assert.ok(peak > 0.1 && peak < 0.99, `${name} peaks at ${String(peak)}`);
    assert.ok(Math.abs(samples[0]) < 0.02, `${name} starts from silence`);
    assert.ok(Math.abs(samples.at(-1)) < 0.001, `${name} ends in silence`);
  }
});

test('the held loop joins its end to its start without a step or a gap', () => {
  assert.equal(fightCloud.loop, true);
  assert.deepEqual(
    cues.filter(({ loop }) => loop),
    [fightCloud],
  );
  const samples = readRecording(recordings[fightCloud.name]);
  const around = [...samples.subarray(-480), ...samples.subarray(0, 480)];
  const steps = around.slice(1).map((value, index) => Math.abs(value - around[index]));

  // One turn of the arms is 222 ms: no encoder has added silence to either end.
  assert.ok(Math.abs(samples.length / RECORDING_RATE - 0.222) < 0.0005);
  assert.ok(steps[479] <= 0.01, `the join steps by ${String(steps[479])}`);
});

test('a recording in any other format is refused rather than played wrong', () => {
  const file = Buffer.from(recordings.punch, 'base64');
  const changed = (change) => {
    const copy = Buffer.from(file);

    change(copy);

    return copy.toString('base64');
  };

  assert.equal(readRecording(recordings.punch).length, (file.length - 44) / 2);

  for (const bad of [
    '',
    changed((copy) => copy.write('OggS')),
    changed((copy) => copy.writeUInt16LE(2, 22)),
    changed((copy) => copy.writeUInt32LE(44100, 24)),
    changed((copy) => copy.writeUInt16LE(24, 34)),
    file.subarray(0, -100).toString('base64'),
  ]) {
    assert.throws(() => readRecording(bad), /mono 16-bit WAV/);
  }
});

test('the shipped page has no part of the instruments that made the recordings', () => {
  const { sources } = JSON.parse(readFileSync('dist/browser-bundle.js.map', 'utf8'));

  assert.ok(sources.some((source) => source.endsWith('audio/recording.ts')));
  assert.deepEqual(
    sources.filter((source) =>
      /audio\/(?:percussion|performance)\.ts|sounds\/effects\/.*json/.test(source),
    ),
    [],
  );
});
