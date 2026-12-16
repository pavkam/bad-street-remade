import { execFileSync } from 'node:child_process';
import { mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { verifyCandidate } from '../reference/compare-candidate.mjs';

// The candidate half of `npm run verify:reference`, alone: build this tree, take the tag's own tape
// definitions and first entries (files only, nothing is installed or built), and replay every tape in
// both graphics profiles against the frozen original observations. It needs no lock and no Python and
// takes a few minutes, so it is the required step before a reference run is queued: it finds a change in
// the candidate's behaviour or in how the tag's entries reach the player long before the full run does.
// It does not re-record the original (that is what verify:reference adds), and says so when it ends.
const tag = 'dos-verification-v1';
const evidenceCommit = '30da342def0e045a49adff4ea7f76b03e1b8fe8d';
const root = fileURLToPath(new URL('../../', import.meta.url));

function git(...args) {
  return execFileSync('git', args, { cwd: root, encoding: 'utf8' }).trim();
}

if (git('rev-parse', '--verify', `refs/tags/${tag}^{commit}`) !== evidenceCommit) {
  throw new Error(
    `Expected ${tag} at ${evidenceCommit}. Run git fetch origin tag ${tag} and retry.`,
  );
}

execFileSync('npm', ['run', 'build'], { cwd: root, stdio: 'inherit' });
const temporary = mkdtempSync(join(tmpdir(), 'badstr-candidate-'));

try {
  // The tag's tape definitions: scenarios, their entry states, frozen expectations and the karate tape.
  const archive = execFileSync(
    'git',
    ['archive', evidenceCommit, 'tests/replays', 'tests/fixtures/karate-followup.json'],
    { cwd: root, maxBuffer: 1 << 28 },
  );

  execFileSync('tar', ['-x', '-C', temporary], { input: archive });
  const frozen = JSON.parse(readFileSync(join(root, 'tests/replays/observations.json'), 'utf8'));
  const random = JSON.parse(readFileSync(join(root, 'tests/replays/random.json'), 'utf8'));

  await verifyCandidate(temporary, { version: 1, records: frozen.records, random }, evidenceCommit);
} finally {
  rmSync(temporary, { recursive: true, force: true });
}
