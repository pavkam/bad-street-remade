import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { dirname, relative, resolve } from 'node:path';
import test from 'node:test';

// A fresh clone runs "npm ci && npm run build && npm test" with no DOS files and no checkout of
// the dos-verification-v1 tag. Everything the default suite reads must therefore be shipped
// authoring input or generated output; only tools/reference and the tag-based camera tool, which
// "npm run verify:reference" drives, may touch the originals.
const SHIPPED_ROOTS = ['assets/', 'src/', 'tests/', 'tools/', 'dist/', 'docs/'];
const ORIGINAL_ONLY = [
  'tools/reference/',
  'tools/artwork/verify-',
  'tools/artwork/original-',
  'tests/replays/original-camera.mjs',
];
// Pure pixel hashing the replays share with the reference tools; it reads no file.
const PURE_REFERENCE_HELPERS = ['tools/reference/observations/projection.mjs'];
const IMPORT = /(?:from|import\()\s*['"](\.{1,2}\/[^'"]+)['"]/g;

function closureOf(entries) {
  const seen = new Set();
  const pending = [...entries];

  while (pending.length > 0) {
    const file = pending.pop();

    if (seen.has(file) || !existsSync(file) || !/\.(mjs|js)$/.test(file)) {
      continue;
    }

    seen.add(file);

    for (const [, specifier] of readFileSync(file, 'utf8').matchAll(IMPORT)) {
      pending.push(relative('.', resolve(dirname(file), specifier)));
    }
  }

  return [...seen].sort();
}

const entries = readdirSync('tests')
  .filter((name) => name.endsWith('.test.mjs'))
  .map((name) => `tests/${name}`);
const closure = closureOf([...entries, 'tools/build/build.mjs', 'tools/build/serve.mjs']);

test('the default suite imports only shipped inputs and never the original-only tools', () => {
  assert.ok(closure.length > entries.length);

  for (const file of closure) {
    assert.ok(
      SHIPPED_ROOTS.some((root) => file.startsWith(root)),
      `${file} is outside the shipped roots`,
    );
    assert.ok(
      PURE_REFERENCE_HELPERS.includes(file) ||
        !ORIGINAL_ONLY.some((prefix) => file.startsWith(prefix)),
      `${file} needs the originals`,
    );
  }
});

test('nothing the default suite runs asks for the evidence checkout or DOS files', () => {
  for (const file of closure.filter((name) => name !== 'tests/shipped-inputs.test.mjs')) {
    const source = readFileSync(file, 'utf8');

    assert.doesNotMatch(source, /--archive|evidence checkout/i, file);
    assert.doesNotMatch(source, /readFileSync\([^)]*\.(exe|com|dat|cga|ega)['"`]/i, file);
  }
});

test('the reference helpers the suite shares touch no file or process', () => {
  for (const file of PURE_REFERENCE_HELPERS) {
    assert.doesNotMatch(readFileSync(file, 'utf8'), /node:(fs|child_process|os)|process\./, file);
  }
});

test('the repository ships no original DOS binaries', () => {
  const tracked = execFileSync('git', ['ls-files'], { encoding: 'utf8' }).split('\n');

  assert.deepEqual(
    tracked.filter(
      (file) => /\.(exe|com|bin|dat|ovl)$/i.test(file) && !file.startsWith('tools/reference/'),
    ),
    [],
  );
});
