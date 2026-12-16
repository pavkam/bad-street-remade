import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { readFileSync, realpathSync } from 'node:fs';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';
import { Worker } from 'node:worker_threads';
import { openingClearTapes } from '../../../tests/replays/opening-clears.mjs';

const tagCommit = '30da342def0e045a49adff4ea7f76b03e1b8fe8d';
// The tagged native build, instruction generator, two recorders and their inputs.
// npm test also writes a production report under docs/verification.
const replayInputs = [
  'analysis/annotations.json',
  'analysis/ports.json',
  'assets',
  'decompiled/executable.json',
  'decompiled/program.json',
  'game',
  'package-lock.json',
  'package.json',
  'src',
  'tests/browser-e2e/baseline.json',
  'tests/ega-reference.mjs',
  'tests/fixtures/karate-followup.json',
  'tests/replays',
  'tests/scene-reference.mjs',
  'tools/build/build.mjs',
  'tools/build_reference.py',
  'tools/native_generate.py',
  'tools/requirements-analysis.txt',
  'tools/verification/reference-template',
  'tsconfig.json',
];

export async function captureObservations(referenceRoot, scenarioId, extras = openingClearTapes) {
  const root = realpathSync(referenceRoot);
  const git = (...args) => execFileSync('git', args, { cwd: root, encoding: 'utf8' }).trim();

  assert.equal(realpathSync(git('rev-parse', '--show-toplevel')), root);
  assert.equal(git('rev-parse', 'HEAD'), tagCommit, 'expected dos-verification-v1 checkout');
  assert.equal(
    git('diff', '--name-only', 'HEAD', '--', ...replayInputs),
    '',
    'tracked tagged replay inputs have changed',
  );
  const { files } = JSON.parse(readFileSync(join(root, 'decompiled/executable.json'), 'utf8'));

  assert.equal(files.length, 7);
  for (const { name, sha256 } of files) {
    const original = readFileSync(join(root, 'game', name));
    assert.equal(createHash('sha256').update(original).digest('hex'), sha256, name);
  }

  const worker = new Worker(new URL('./reader.mjs', import.meta.url), {
    workerData: { root, scenarioId, extras },
    argv: scenarioId ? ['--verify', scenarioId] : [],
    stdout: true,
  });

  // The unchanged tagged recorder prints legacy verification progress to stdout.
  worker.stdout.pipe(process.stderr, { end: false });

  return new Promise((resolve, reject) => {
    let capture;

    worker.on('message', (message) => {
      capture = message;
    });
    worker.on('error', reject);
    worker.on('exit', (code) => {
      if (code !== 0 || !capture) {
        reject(new Error(`observation reader exited ${code} without a complete recording`));
      } else {
        resolve(capture);
      }
    });
  });
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const [, , root, id] = process.argv;

  assert.ok(
    root,
    'Usage: node tools/reference/observations/capture.mjs BUILT_TAG_CHECKOUT [tape-id]',
  );
  console.log(JSON.stringify(await captureObservations(root, id)));
}
