import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import {
  closeSync,
  cpSync,
  lstatSync,
  mkdirSync,
  mkdtempSync,
  openSync,
  readFileSync,
  rmSync,
} from 'node:fs';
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

function captureOriginal(checkout, output) {
  const file = openSync(output, 'wx');

  try {
    execFileSync(process.execPath, ['tests/replays/capture-original.mjs', '--capture'], {
      cwd: checkout,
      stdio: ['ignore', file, 'inherit'],
    });
  } finally {
    closeSync(file);
  }

  return JSON.parse(readFileSync(output, 'utf8'));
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
const reference = join(temporary, 'reference');
const candidate = join(temporary, 'candidate');
const install = ['ci', '--no-audit', '--no-fund'];

try {
  run(
    'git',
    ['clone', '--quiet', '--local', '--branch', tag, '--single-branch', root, reference],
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
    const captures = captureOriginal(reference, join(temporary, 'captures.json'));
    const { verifyCandidate } = await import(
      pathToFileURL(join(candidate, 'tools/reference/compare-candidate.mjs')).href
    );

    await verifyCandidate(reference, captures, evidenceCommit);
    run('.analysis/venv/bin/python', ['tools/verification/actors/verify_karate.py'], reference);
  }

  run('npm', ['run', 'test:original'], reference);
} finally {
  rmSync(temporary, { recursive: true, force: true });
}
