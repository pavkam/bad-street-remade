import assert from 'node:assert/strict';
import { execFileSync, spawn } from 'node:child_process';
import { createHash } from 'node:crypto';
import { cpSync, lstatSync, mkdirSync, mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const tag = 'dos-verification-v1';
const evidenceCommit = '30da342def0e045a49adff4ea7f76b03e1b8fe8d';
const root = fileURLToPath(new URL('../', import.meta.url));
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

function checkOriginalFiles(checkout) {
  const manifest = JSON.parse(readFileSync(join(checkout, 'decompiled/executable.json'), 'utf8'));

  for (const { name, sha256 } of manifest.files) {
    const bytes = readFileSync(join(checkout, 'game', name));

    if (createHash('sha256').update(bytes).digest('hex') !== sha256) {
      throw new Error(`Evidence checksum failed for ${name}`);
    }
  }
}

let resolved;

try {
  resolved = execFileSync('git', ['rev-parse', '--verify', `refs/tags/${tag}^{commit}`], {
    cwd: root,
    encoding: 'utf8',
    stdio: ['ignore', 'pipe', 'ignore'],
  }).trim();
} catch {
  throw new Error(`Missing reference tag. Run git fetch origin tag ${tag} and retry.`);
}

if (resolved !== evidenceCommit) {
  throw new Error(`Expected ${tag} at ${evidenceCommit}, found ${resolved}`);
}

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
  run(
    'git',
    ['clone', '--quiet', '--no-hardlinks', '--branch', tag, '--single-branch', root, reference],
    root,
  );
  // Check the checkout itself as well: another Git process may have moved the tag during clone.
  const revision = execFileSync('git', ['rev-parse', 'HEAD'], { cwd: reference, encoding: 'utf8' });

  if (revision.trim() !== evidenceCommit) {
    throw new Error(`Cloned reference at unexpected revision ${revision.trim()}`);
  }

  checkOriginalFiles(reference);

  if (!originalOnly) {
    copyCandidate(candidate);
    run('npm', install, candidate);
    run('npm', ['run', 'build'], candidate);
  }

  run('npm', install, reference);

  if (!originalOnly) {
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

    await verifyCandidate(reference, captures, evidenceCommit);
    run(process.execPath, ['tools/reference/observations/opening.mjs', reference], candidate);
    run(
      process.execPath,
      ['tests/replays/original-camera.mjs', '--archive', reference, '--check-art'],
      candidate,
    );
    run(
      process.execPath,
      ['tools/artwork/verify-street-cues.mjs', '--archive', reference],
      candidate,
    );
    const python = join(reference, '.analysis/venv/bin/python');
    const cueRecorder = join(candidate, 'tests/audio-cues/capture-original.py');

    for (const [fixture, options] of [
      ['original.tsv', []],
      ['phrasing.tsv', ['--phrasing']],
    ]) {
      const recorded = execFileSync(python, [cueRecorder, reference, ...options], {
        encoding: 'utf8',
      });

      assert.equal(
        recorded,
        readFileSync(join(candidate, 'tests/audio-cues', fixture), 'utf8'),
        fixture,
      );
    }

    console.log('Matched original playback for all 23 cues and all recorded phrasing steps.');
    run('.analysis/venv/bin/python', ['tools/verification/actors/verify_karate.py'], reference);
  }

  run('npm', ['run', 'test:original'], reference);
} finally {
  removeTemporary();
}
