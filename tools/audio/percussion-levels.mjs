// Level and spectrum of the recording of every cue as the sink mixes it.
// Usage: node tools/audio/percussion-levels.mjs [dist]   (needs a build)
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';

const dist = resolve(process.argv[2] ?? 'dist');
const module = (path) => import(pathToFileURL(resolve(dist, path)));
const { readRecording, RECORDING_RATE: RATE } = await module('audio/recording.js');
const { default: recordings } = await module('compiled-sounds.js');
/** CUE_VOLUME of the sink. */
const CUE_VOLUME = 0.45;
const db = (value) => (20 * Math.log10(Math.max(value, 1e-6))).toFixed(1);
const rms = (x) => Math.sqrt(x.reduce((sum, v) => sum + v * v, 0) / x.length);

console.log('sound               ms  peakDb  loudest55msDb  above300Hz%  zeroCrossHz');

for (const [name, recording] of Object.entries(recordings)) {
  const x = readRecording(recording).map((v) => v * CUE_VOLUME);
  const window = Math.round(RATE * 0.0556);
  let loudest = 0;

  for (let at = 0; at + window <= x.length; at += 256) {
    loudest = Math.max(loudest, rms(x.subarray(at, at + window)));
  }

  let low = 0;
  const coefficient = 1 - Math.exp((-2 * Math.PI * 300) / RATE);
  const high = x.map((v) => v - (low += coefficient * (v - low)));
  let crossings = 0;

  for (let i = 1; i < x.length; i++) {
    crossings += x[i - 1] < 0 !== x[i] < 0 ? 1 : 0;
  }

  console.log(
    name.padEnd(18),
    String(Math.round((x.length * 1000) / RATE)).padStart(4),
    db(x.reduce((most, v) => Math.max(most, Math.abs(v)), 0)).padStart(7),
    db(loudest || rms(x)).padStart(12),
    String(Math.round((100 * rms(high)) / rms(x))).padStart(11),
    String(Math.round((crossings * RATE) / 2 / x.length)).padStart(12),
  );
}
