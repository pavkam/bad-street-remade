import { execFileSync } from 'node:child_process';
import { cpSync, mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

// The evidence tag contains the seven originals, their hashes and the test-only x86 oracle.
const evidence = 'dos-verification-v1';
const root = fileURLToPath(new URL('../', import.meta.url));
const originalOnly = process.argv.includes('--original-only');

function run(command, args, cwd) {
  execFileSync(command, args, { cwd, stdio: 'inherit' });
}

try {
  execFileSync('git', ['rev-parse', '--verify', '--quiet', `refs/tags/${evidence}^{commit}`], {
    cwd: root,
    stdio: 'ignore',
  });
} catch {
  throw new Error(
    `The original comparison needs a Git checkout with the evidence tag. Run git fetch origin tag ${evidence} and retry.`,
  );
}

const temporary = mkdtempSync(join(tmpdir(), 'badstr-reference-'));
const checkout = join(temporary, 'game');

try {
  run(
    'git',
    [
      '-c',
      'advice.detachedHead=false',
      'clone',
      '--quiet',
      '--local',
      '--branch',
      evidence,
      '--single-branch',
      root,
      checkout,
    ],
    root,
  );

  if (!originalOnly) {
    // Compare the working tree, including local edits and deletions, with the archived oracle.
    for (const path of [
      'src',
      'assets',
      'index.html',
      'tsconfig.json',
      'tests/replays',
      'tests/gameplay-replays.test.mjs',
      'tests/fixtures/karate-followup.json',
      'tests/karate-followup.test.mjs',
    ]) {
      rmSync(join(checkout, path), { recursive: true, force: true });
      cpSync(join(root, path), join(checkout, path), { recursive: true });
    }

    // This recorder belongs to the evidence checkout. It executes the original game
    // against the current scenarios and checks the committed observations.
    run('git', ['restore', '--worktree', '--', 'tests/replays/capture-original.mjs'], checkout);
  }

  run('npm', ['ci', '--no-audit', '--no-fund'], checkout);

  if (!originalOnly) {
    run('npm', ['test'], checkout);
    run('node', ['tests/replays/capture-original.mjs'], checkout);
    run('.analysis/venv/bin/python', ['tools/verification/actors/verify_karate.py'], checkout);
  }

  run('npm', ['run', 'test:original'], checkout);
} finally {
  rmSync(temporary, { recursive: true, force: true });
}
