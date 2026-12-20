import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { dirname, relative, resolve } from 'node:path';
import test from 'node:test';

// A fresh clone runs "npm ci && npm run build && npm test" with no game binaries and no evidence
// checkout. Everything the default suite reads must therefore be shipped
// authoring input or generated output.
const SHIPPED_ROOTS = ['assets/', 'src/', 'tests/', 'tools/', 'dist/', 'docs/'];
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

const entries = ['tests', 'tests/gameplay'].flatMap((directory) =>
  readdirSync(directory)
    .filter((name) => name.endsWith('.test.mjs'))
    .map((name) => `${directory}/${name}`),
);
const closure = closureOf([...entries, 'tools/build/build.mjs', 'tools/build/serve.mjs']);

test('the default suite imports only shipped inputs', () => {
  assert.ok(closure.length > entries.length);

  for (const file of closure) {
    assert.ok(
      SHIPPED_ROOTS.some((root) => file.startsWith(root)),
      `${file} is outside the shipped roots`,
    );
  }
});

test('nothing the default suite runs asks for the evidence checkout or binary game files', () => {
  for (const file of closure.filter((name) => name !== 'tests/shipped-inputs.test.mjs')) {
    const source = readFileSync(file, 'utf8');

    assert.doesNotMatch(source, /--archive|evidence checkout/i, file);
    assert.doesNotMatch(source, /readFileSync\([^)]*\.(exe|com|dat|cga|ega)['"`]/i, file);
  }
});

test('the repository ships no game binaries', () => {
  const tracked = execFileSync('git', ['ls-files'], { encoding: 'utf8' }).split('\n');

  assert.deepEqual(
    tracked.filter((file) => /\.(exe|com|bin|dat|ovl)$/i.test(file)),
    [],
  );
});
