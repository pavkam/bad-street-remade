import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';

// The evidence tag, prepared as a checkout (a "prepared archive"), and the steps that need only that
// checkout and a built candidate. npm run prepare:archive makes the checkout, npm run verify:archive runs
// the steps, and npm run verify:reference uses both from here, so there is one list of each.
export const TAG = 'dos-verification-v1';
export const EVIDENCE_COMMIT = '30da342def0e045a49adff4ea7f76b03e1b8fe8d';

function run(command, args, cwd) {
  execFileSync(command, args, { cwd, stdio: 'inherit' });
}

/** The tag's commit in the repository at `root`; stops with the fetch command when it is missing. */
export function resolveTag(root) {
  let resolved;

  try {
    resolved = execFileSync('git', ['rev-parse', '--verify', `refs/tags/${TAG}^{commit}`], {
      cwd: root,
      encoding: 'utf8',
      stdio: ['ignore', 'pipe', 'ignore'],
    }).trim();
  } catch {
    throw new Error(`Missing reference tag. Run git fetch origin tag ${TAG} and retry.`);
  }

  if (resolved !== EVIDENCE_COMMIT) {
    throw new Error(`Expected ${TAG} at ${EVIDENCE_COMMIT}, found ${resolved}`);
  }
}

/** The seven original files of a checkout against the hashes the tag recorded for them. */
export function checkOriginalFiles(checkout) {
  const manifest = JSON.parse(readFileSync(join(checkout, 'decompiled/executable.json'), 'utf8'));

  for (const { name, sha256 } of manifest.files) {
    const bytes = readFileSync(join(checkout, 'game', name));

    if (createHash('sha256').update(bytes).digest('hex') !== sha256) {
      throw new Error(`Evidence checksum failed for ${name}`);
    }
  }
}

/**
 * Makes the prepared archive in `directory` (which must not exist): a clone of the tag from the
 * repository at `root`, its revision and the seven original files checked, its packages installed and
 * the reference built (which also makes the Python environment the cue recorder needs).
 */
export function prepareArchive(root, directory) {
  assert.ok(!existsSync(directory), `${directory} exists; prepare a new directory`);
  resolveTag(root);
  run(
    'git',
    ['clone', '--quiet', '--no-hardlinks', '--branch', TAG, '--single-branch', root, directory],
    root,
  );
  // Check the checkout itself as well: another Git process may have moved the tag during clone.
  const revision = execFileSync('git', ['rev-parse', 'HEAD'], { cwd: directory, encoding: 'utf8' });

  if (revision.trim() !== EVIDENCE_COMMIT) {
    throw new Error(`Cloned reference at unexpected revision ${revision.trim()}`);
  }

  checkOriginalFiles(directory);
  run('npm', ['ci', '--no-audit', '--no-fund'], directory);
  run('npm', ['run', 'build:reference'], directory);
}

/** A prepared archive is the tag's commit with its files intact and its reference and Python built. */
export function assertPreparedArchive(archive) {
  const revision = execFileSync('git', ['rev-parse', 'HEAD'], { cwd: archive, encoding: 'utf8' });

  assert.equal(revision.trim(), EVIDENCE_COMMIT, `${archive} is not at ${TAG}`);
  checkOriginalFiles(archive);
  assert.ok(
    existsSync(join(archive, '.analysis/venv/bin/python')),
    `${archive} has no .analysis/venv: run npm run prepare:archive`,
  );
}

/**
 * The steps that compare the built candidate in `candidate` with the original in the prepared archive:
 * the title and splash pixels, the street camera and its artwork, the grey stoops (streets 1 and 6)
 * against the original's underlay, actors and glyph 255, the street hit cues and end gates,
 * the high-score name entry, the stage cards, the stage clear, two players, game over, the menu and demo,
 * and the keyboard (each recorded again, equal to its fixture) and both cue recordings (all 23 cues, every phrasing step). Each stops the run at its first difference.
 */
export function verifyArchive(archive, candidate) {
  assertPreparedArchive(archive);
  run(process.execPath, ['tools/reference/observations/opening.mjs', archive], candidate);
  run(
    process.execPath,
    ['tests/replays/original-camera.mjs', '--archive', archive, '--check-art'],
    candidate,
  );
  // The camera step above checks streets 2 to 5; the grey stoops of streets 1 and 6 are this one.
  run(process.execPath, ['tools/artwork/verify-street-one.mjs', '--archive', archive], candidate);
  run(process.execPath, ['tools/artwork/verify-street-cues.mjs', '--archive', archive], candidate);
  run(process.execPath, ['tools/reference/record-name-entries.mjs', archive], candidate);
  // Every screen outside the stage loop and the keyboard, recorded again and equal to its fixture.
  for (const subject of ['stage-cards', 'stage-count', 'two-players', 'game-over', 'menu']) {
    run(process.execPath, ['tools/reference/record-frames.mjs', archive, subject], candidate);
  }

  run(process.execPath, ['tools/reference/record-keyboard.mjs', archive], candidate);
  const python = join(archive, '.analysis/venv/bin/python');
  const cueRecorder = join(candidate, 'tests/audio-cues/capture-original.py');

  for (const [fixture, options] of [
    ['original.tsv', []],
    ['phrasing.tsv', ['--phrasing']],
  ]) {
    const recorded = execFileSync(python, [cueRecorder, archive, ...options], {
      encoding: 'utf8',
    });

    assert.equal(
      recorded,
      readFileSync(join(candidate, 'tests/audio-cues', fixture), 'utf8'),
      fixture,
    );
  }

  console.log('Matched original playback for all 23 cues and all recorded phrasing steps.');
}
