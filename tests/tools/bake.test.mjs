import assert from 'node:assert/strict';
import { cpSync, mkdtempSync, readFileSync, renameSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import test from 'node:test';
import { readRecording, RECORDING_RATE } from '../../dist/audio/recording.js';
import { bake, outOfDate } from '../../tools/audio/bake.mjs';
import { wav } from '../../tools/audio/wav.mjs';

test('the recordings in the repository are what their scores give', () => {
  assert.deepEqual(outOfDate(), [], 'run npm run sounds:bake');
});

test('baking twice gives the same bytes', () => {
  assert.deepEqual(bake(), bake());
});

test('a changed, missing or stray recording is named', (t) => {
  const folder = mkdtempSync(join(tmpdir(), 'badstr-bake-'));

  t.after(() => rmSync(folder, { recursive: true, force: true }));
  cpSync('assets/sounds', folder, { recursive: true });
  const punch = readFileSync(join(folder, 'punch.wav'));

  punch.writeInt16LE(punch.readInt16LE(1000) + 20, 1000);
  writeFileSync(join(folder, 'punch.wav'), punch);
  renameSync(join(folder, 'kick.wav'), join(folder, 'boot.wav'));
  assert.deepEqual(outOfDate(folder).sort(), [
    'boot.wav has no score',
    'kick.wav is missing',
    'punch.wav is not what its score gives',
  ]);
});

test('a WAV file keeps every sample to half a step and refuses what would clip', () => {
  const samples = Float32Array.from({ length: 1000 }, (_, index) => Math.sin(index) * 0.99);
  const read = readRecording(wav(samples, RECORDING_RATE).toString('base64'));

  assert.equal(read.length, samples.length);
  assert.ok(read.every((value, index) => Math.abs(value - samples[index]) <= 0.5 / 32768 + 1e-9));
  assert.throws(() => wav([0, 1.01], RECORDING_RATE), /full scale/);
});
