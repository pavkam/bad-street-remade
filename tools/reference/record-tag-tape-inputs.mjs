// Records the tape definitions of the evidence tag (dos-verification-v1) that the candidate replays use:
// per tape its input (menu keys, key edges, first entry, frames) and the number of random requests, in
// tests/fixtures/tag-tape-inputs.json. tests/tag-tape-inputs.test.mjs holds the game's own definitions to
// it, so that the tag does not have to be at hand to know the candidate plays the tag's tapes.
// Run:  node tools/reference/record-tag-tape-inputs.mjs   (needs the tag in this clone; nothing is installed)
import { execFileSync } from 'node:child_process';
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { openingClearTapes } from '../../tests/replays/opening-clears.mjs';
import { exportReplayContract } from './replay-contract.mjs';

const evidenceCommit = '30da342def0e045a49adff4ea7f76b03e1b8fe8d';
const root = fileURLToPath(new URL('../../', import.meta.url));
const temporary = mkdtempSync(join(tmpdir(), 'badstr-tag-inputs-'));

try {
  const archive = execFileSync(
    'git',
    ['archive', evidenceCommit, 'tests/replays', 'tests/fixtures/karate-followup.json'],
    { cwd: root, maxBuffer: 1 << 28 },
  );

  execFileSync('tar', ['-x', '-C', temporary], { input: archive });
  const frozen = JSON.parse(readFileSync(join(root, 'tests/replays/observations.json'), 'utf8'));
  const random = JSON.parse(readFileSync(join(root, 'tests/replays/random.json'), 'utf8'));
  const contract = JSON.parse(
    await exportReplayContract(
      temporary,
      { version: 1, records: frozen.records, random },
      evidenceCommit,
      openingClearTapes,
    ),
  );

  writeFileSync(
    join(root, 'tests/fixtures/tag-tape-inputs.json'),
    `${JSON.stringify(
      Object.fromEntries(
        contract.tapes.map(({ input, randomRequests }) => [input.id, { input, randomRequests }]),
      ),
    )}\n`,
  );
} finally {
  rmSync(temporary, { recursive: true, force: true });
}
