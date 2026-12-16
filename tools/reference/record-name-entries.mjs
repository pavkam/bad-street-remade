// Records the original's high-score name entry for every case of tests/replays/name-cases.mjs in both
// graphics profiles, on the prepared archive of the tagged original (npm run prepare:archive), and
// compares the recording with tests/fixtures/name-entry.json (exit 1 when it differs).
//   node tools/reference/record-name-entries.mjs <archive>           compare with the fixture
//   node tools/reference/record-name-entries.mjs <archive> --write   write the fixture when there is none yet
// A fixture is never overwritten: it records the original (see tools/reference/observations/README.md).
import assert from 'node:assert/strict';
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { loadOriginalAssets } from './observations/extra.mjs';
import { recordNameEntry } from './observations/name-entry.mjs';
import { nameCases } from '../../tests/replays/name-cases.mjs';

const FIXTURE = new URL('../../tests/fixtures/name-entry.json', import.meta.url);
const [archiveArgument, option] = process.argv.slice(2);

assert.ok(
  archiveArgument,
  'usage: node tools/reference/record-name-entries.mjs <archive> [--write]',
);
const archive = resolve(archiveArgument);
const { createSceneReference } = await import(
  pathToFileURL(join(archive, 'tests/scene-reference.mjs')).href
);
const assets = loadOriginalAssets(archive);
const records = {};

for (const spec of nameCases) {
  for (const graphics of ['cga', 'ega']) {
    records[`${spec.id}/${graphics}`] = recordNameEntry(
      createSceneReference,
      assets,
      spec,
      graphics,
    );
  }
}

if (option === '--write') {
  assert.ok(!existsSync(FIXTURE), 'tests/fixtures/name-entry.json exists; it is never overwritten');
  writeFileSync(FIXTURE, `${JSON.stringify(records)}\n`);
} else {
  assert.deepEqual(JSON.parse(JSON.stringify(records)), JSON.parse(readFileSync(FIXTURE, 'utf8')));
  console.log(`${Object.keys(records).length} name-entry recordings equal the fixture`);
}
