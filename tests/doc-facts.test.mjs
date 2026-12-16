import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import test from 'node:test';

// What tests/doc-paths.test.mjs cannot see in the guides: the facts a name or a number states.
// Four kinds are held to the code: the tape and recording counts, the npm scripts, the names in the
// guides' import tables and the CAPS names. Prose is not tested.
const tracked = execFileSync('git', ['ls-files'], { encoding: 'utf8' }).split('\n').filter(Boolean);
const HISTORICAL_LOG = 'docs/evidence/removed-actor-routines.md';
const docs = tracked.filter(
  (file) =>
    (file === 'README.md' || (file.startsWith('docs/') && file.endsWith('.md'))) &&
    file !== HISTORICAL_LOG,
);
const text = (file) => readFileSync(file, 'utf8');
const code = tracked
  .filter(
    (file) => /^(?:src|examples|tests|tools|\.github)\//.test(file) || file === 'package.json',
  )
  .filter((file) => /\.(?:ts|mjs|js|json|yml)$/.test(file))
  .map(text)
  .join('\n');

// The tag's own scripts, which the docs run in a disposable clone of the tag, not here.
const SCRIPTS_OF_THE_TAG = new Set(['build:reference']);

test('the npm scripts the docs run exist', () => {
  const scripts = new Set(Object.keys(JSON.parse(text('package.json')).scripts));
  const missing = [];

  for (const doc of docs) {
    for (const [, name] of text(doc).matchAll(/npm run ([a-z][a-z0-9:-]*)/g)) {
      if (!scripts.has(name) && !SCRIPTS_OF_THE_TAG.has(name)) {
        missing.push(`${doc}: npm run ${name}`);
      }
    }
  }

  assert.deepEqual(missing, []);
});

test('the names in the import tables are exported by the module named', () => {
  const missing = [];

  for (const doc of docs) {
    for (const line of text(doc).split('\n')) {
      const row = line.match(/^\|\s*(.+?)\s*\|\s*`(src\/[^`<]+\.ts)`\s*\|\s*$/);

      if (!row) {
        continue;
      }

      const module = text(row[2]);

      for (const [, name] of row[1].matchAll(/`([A-Za-z_]\w*)`/g)) {
        const exported = new RegExp(
          `export\\s+(?:declare\\s+)?(?:abstract\\s+)?(?:async\\s+)?(?:const|function\\*?|class|interface|type|enum|let)\\s+${name}\\b|export\\s*\\{[^}]*\\b${name}\\b[^}]*\\}`,
        );

        if (!exported.test(module)) {
          missing.push(`${doc}: ${name} is not exported by ${row[2]}`);
        }
      }
    }
  }

  assert.deepEqual(missing, []);
});

test('the CAPS names the docs put in backticks exist in the code', () => {
  const missing = [];

  for (const doc of docs) {
    for (const [, name] of text(doc).matchAll(/`([A-Z][A-Z0-9]*(?:_[A-Z0-9]+)+)`/g)) {
      if (!code.includes(name)) {
        missing.push(`${doc}: ${name}`);
      }
    }
  }

  assert.deepEqual(missing, []);
});

test('compatibility.md counts the tapes and recordings the observations hold', () => {
  const records = Object.values(JSON.parse(text('tests/replays/observations.json')).records);
  const keys = Object.keys(JSON.parse(text('tests/replays/observations.json')).records);
  const tapes = new Set(keys.map((key) => key.split('/')[0]));
  const rows = text('docs/evidence/replay-coverage-matrix.md')
    .split('\n')
    .filter((line) => /^\| [a-z0-9-]+ \| \d+ \| /.test(line))
    .map((line) => line.split('|').map((cell) => cell.trim()));
  const fromTheTag = rows.filter((row) => row[5] === 'tag tape').length;
  const framesPerProfile = rows.reduce((sum, row) => sum + Number(row[4]), 0);
  const intervals = records.reduce((sum, record) => sum + record.intervals.length, 0);
  const number = (digits) => Number(digits.replace(/,/g, ''));
  const page = text('docs/evidence/compatibility.md').replace(/\s+/g, ' ');
  const stated = page.match(
    /all (\d+) tapes .*?\(([\d,]+) recordings, ([\d,]+) intervals of 32 frames, ([\d,]+) gameplay frames in total, ([\d,]+) per profile\)/,
  );
  const origin = page.match(/(\d+) tapes come from the tag, (\d+) were recorded later/);

  assert.ok(stated, 'the Graphics profiles bullet states the tape and recording counts');
  assert.ok(origin, 'the Tapes section states where the tapes come from');
  assert.deepEqual(stated.slice(1).map(number), [
    tapes.size,
    keys.length,
    intervals,
    framesPerProfile * 2,
    framesPerProfile,
  ]);
  assert.deepEqual(origin.slice(1).map(number), [fromTheTag, rows.length - fromTheTag]);
  assert.equal(rows.length, tapes.size, 'every tape of the matrix has observations');
});
