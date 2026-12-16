import assert from 'node:assert/strict';
import { execFileSync, spawn } from 'node:child_process';
import { cpSync, lstatSync, mkdirSync, mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import {
  EVIDENCE_COMMIT,
  prepareArchive,
  resolveTag,
  verifyArchive,
} from '../reference/archive.mjs';

const root = fileURLToPath(new URL('../../', import.meta.url));
const originalOnly = process.argv.includes('--original-only');

function run(command, args, cwd) {
  execFileSync(command, args, { cwd, stdio: 'inherit' });
}

function copyCandidate(destination) {
  // Include additions and local edits. Skip unstaged deletions and ignored build outputs.
  const files = execFileSync(
    'git',
    ['ls-files', '-z', '--cached', '--others', '--exclude-standard'],
    {
      cwd: root,
      encoding: 'utf8',
    },
  );

  for (const file of files.split('\0').filter(Boolean)) {
    const source = join(root, file);
    const target = join(destination, file);
    const stat = lstatSync(source, { throwIfNoEntry: false });

    if (stat && !stat.isDirectory()) {
      mkdirSync(dirname(target), { recursive: true });
      cpSync(source, target, { verbatimSymlinks: true });
    }
  }
}

resolveTag(root);

const temporary = mkdtempSync(join(tmpdir(), 'badstr-reference-'));

// `finally` below removes the directory on success and on failure, but a signal does not run it while a
// blocking child is executing and a kill cannot be handled at all, so the directories (about 300 MB each)
// used to leak. A detached sentinel outlives this process and removes the directory once it is gone.
// No signal handlers: the blocking children would delay them, and a plain kill must still end the run.
function removeTemporary() {
  rmSync(temporary, { recursive: true, force: true });
}

spawn(
  '/bin/sh',
  [
    '-c',
    'while kill -0 "$1" 2>/dev/null; do sleep 2; done; sleep 5; rm -rf "$2"; sleep 30; rm -rf "$2"',
    'sentinel',
    String(process.pid),
    temporary,
  ],
  { detached: true, stdio: 'ignore' },
).unref();

const reference = join(temporary, 'reference');
const candidate = join(temporary, 'candidate');
const install = ['ci', '--no-audit', '--no-fund'];

try {
  prepareArchive(root, reference);

  if (!originalOnly) {
    copyCandidate(candidate);
    run('npm', install, candidate);
    run('npm', ['run', 'build'], candidate);
    // The steps that need only the archive come before the long replays: a tool fault shows first.
    verifyArchive(reference, candidate);
    run('npm', ['test'], reference);
    const { captureObservations } = await import(
      pathToFileURL(join(candidate, 'tools/reference/observations/capture.mjs')).href
    );
    const captures = await captureObservations(reference);
    const frozen = JSON.parse(
      readFileSync(join(candidate, 'tests/replays/observations.json'), 'utf8'),
    );

    for (const [label, record] of Object.entries(captures.records)) {
      assert.deepEqual(record, frozen.records[label], `${label}: independent observations changed`);
    }

    assert.deepEqual(Object.keys(captures.records).sort(), Object.keys(frozen.records).sort());
    const frozenRandom = JSON.parse(
      readFileSync(join(candidate, 'tests/replays/random.json'), 'utf8'),
    );

    for (const [id, draws] of Object.entries(captures.random)) {
      assert.deepEqual(draws, frozenRandom[id], `${id}: independent random requests changed`);
    }

    // The cue cells and the passes of the main loop, frame by frame (tests/replays/sound-frames.mjs).
    assert.deepEqual(
      captures.sound,
      JSON.parse(readFileSync(join(candidate, 'tests/fixtures/sound-frames.json'), 'utf8')),
      'independent sound observations changed',
    );

    const { verifyCandidate } = await import(
      pathToFileURL(join(candidate, 'tools/reference/compare-candidate.mjs')).href
    );

    await verifyCandidate(reference, captures, EVIDENCE_COMMIT);
    run('.analysis/venv/bin/python', ['tools/verification/actors/verify_karate.py'], reference);
  }

  run('npm', ['run', 'test:original'], reference);
} finally {
  removeTemporary();
}
