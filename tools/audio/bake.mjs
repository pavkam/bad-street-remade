#!/usr/bin/env node
/**
 * Makes the recordings of the effects, assets/sounds/<cue>.wav, from their scores in src/sounds/effects.
 *
 *   npm run sounds:bake                  build, make every recording, build the game with them
 *   node tools/audio/bake.mjs --check    after a build: say which recordings are out of date, and fail
 *
 * It is arithmetic alone, with seeded noise, so the same scores give the same files. The sample rate and the
 * format are those of src/audio/recording.ts.
 */
import { mkdirSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { readRecording, RECORDING_RATE } from '../../dist/audio/recording.js';
import { renderEffect } from '../../dist/sounds/effects/index.js';
import { scores } from '../../dist/sounds/effects/scores.js';
import { inRoot } from '../build/page-bundle.mjs';
import { RECORDINGS } from '../build/recordings.mjs';
import { wav } from './wav.mjs';

/** Another machine's sine or power can differ in its last digit, which moves a sample by one step at most. */
const TOLERANCE = 1.5 / 32768;

const folder = inRoot(RECORDINGS);

/** Every recording as its score makes it now, by the name of its cue. */
export function bake() {
  return new Map(
    Object.entries(scores).map(([name, score]) => [name, wav(renderEffect(score), RECORDING_RATE)]),
  );
}

function isSame(file, expected) {
  const [a, b] = [file, expected].map((bytes) => readRecording(bytes.toString('base64')));

  return a.length === b.length && a.every((value, at) => Math.abs(value - b[at]) < TOLERANCE);
}

/** What is wrong with the recordings in a folder, a line for each: missing, out of date or without a score. */
export function outOfDate(directory = folder) {
  const expected = bake();
  const files = new Set(readdirSync(directory).filter((file) => file.endsWith('.wav')));
  const problems = [];

  for (const [name, bytes] of expected) {
    if (!files.delete(`${name}.wav`)) {
      problems.push(`${name}.wav is missing`);
    } else if (!isSame(readFileSync(`${directory}/${name}.wav`), bytes)) {
      problems.push(`${name}.wav is not what its score gives`);
    }
  }

  return [...problems, ...[...files].map((file) => `${file} has no score`)];
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  mkdirSync(folder, { recursive: true });

  if (process.argv.includes('--check')) {
    const problems = outOfDate();

    console.log(problems.join('\n') || 'Every recording is what its score gives.');
    process.exitCode = problems.length ? 1 : 0;
  } else {
    const made = bake();
    let bytes = 0;

    for (const file of readdirSync(folder)) {
      if (file.endsWith('.wav') && !made.has(file.slice(0, -'.wav'.length))) {
        rmSync(`${folder}/${file}`);
        console.log(`${file} removed: it has no score`);
      }
    }

    for (const [name, file] of made) {
      writeFileSync(`${folder}/${name}.wav`, file);
      bytes += file.length;
    }

    console.log(`${made.size} recordings, ${(bytes / 1e6).toFixed(2)} MB`);
  }
}
