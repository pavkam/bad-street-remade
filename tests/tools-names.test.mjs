import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs';
import { dirname, join, relative, resolve } from 'node:path';
import test from 'node:test';
import { fileURLToPath } from 'node:url';

// The tools and the replay scripts that only a reference run starts (verify:archive, verify:reference,
// route search) are not run by npm test, and they name files by text. Twice a rename left such a name
// behind and only the reference run saw it. This test reads them, it does not run them (importing a
// tool runs it): every script parses, every relative import resolves, and every path written as a
// literal exists in this tree or is one of the paths that live in the evidence tag only.
//
// What it cannot see: a name put together from parts (the patch picture file names that stopped the
// reference before 0ef8ecc were `${prefix}-${entry}-${profile}.png`) or a field read by text. The
// steps of verify:archive catch those; tests/street-patch-names.test.mjs covers that one.
const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');

/** Paths of the evidence tag (dos-verification-v1), which the scripts read through the prepared archive. */
const ARCHIVE_ONLY = new Set([
  'tests/scene-reference.mjs',
  'tests/ega-reference.mjs',
  'tests/replays/capture-original.mjs',
  'tests/replays/expected.json',
  'tools/build_reference.py',
  'tools/native_generate.py',
  'tools/requirements-analysis.txt',
  'tools/verification/actors/verify_karate.py',
  // compare-builds falls back to the adapter's place before it had a folder, for builds of that age.
  'tests/adapters/recorded-entity.mjs',
]);

function scriptsUnder(directory) {
  const found = [];

  for (const name of readdirSync(join(root, directory))) {
    const path = `${directory}/${name}`;

    if (statSync(join(root, path)).isDirectory()) {
      found.push(...scriptsUnder(path));
    } else if (path.endsWith('.mjs')) {
      found.push(path);
    }
  }

  return found;
}

const scripts = [
  ...scriptsUnder('tools'),
  ...readdirSync(join(root, 'tests/replays'))
    .filter((name) => name.endsWith('.mjs'))
    .map((name) => `tests/replays/${name}`),
];

// A specifier with a ${} in it names a file the script makes itself (tools/build/build-page.mjs): not checked.
const IMPORT = /(?:\bfrom\s*|\bimport\s*\(\s*)['"](\.{1,2}\/[^'"$]+)['"]/g;
const PATH_LITERAL =
  /['"`]((?:assets|tests|tools|src|docs)\/[A-Za-z0-9_\-./]+\.[A-Za-z0-9]+)['"`]/g;

test('the scripts are found', () => {
  assert.ok(scripts.length > 40, `${scripts.length} scripts`);
  assert.ok(scripts.includes('tools/artwork/street-strips.mjs'));
  assert.ok(scripts.includes('tests/replays/original-camera.mjs'));
});

test('every tool and replay script parses', () => {
  for (const script of scripts) {
    try {
      execFileSync(process.execPath, ['--check', script], { cwd: root, stdio: 'pipe' });
    } catch (error) {
      assert.fail(`${script}: ${error.stderr}`);
    }
  }
});

test('every relative import of the scripts resolves', () => {
  for (const script of scripts) {
    const text = readFileSync(join(root, script), 'utf8');

    for (const [, specifier] of text.matchAll(IMPORT)) {
      const target = relative(root, resolve(root, dirname(script), specifier));

      assert.ok(
        existsSync(join(root, target)),
        `${script} imports ${specifier}: ${target} is missing`,
      );
    }
  }
});

test('every path a script writes as a literal exists, or is one the evidence tag holds', () => {
  const used = new Set();

  for (const script of scripts) {
    const text = readFileSync(join(root, script), 'utf8');

    for (const [, path] of text.matchAll(PATH_LITERAL)) {
      if (ARCHIVE_ONLY.has(path)) {
        used.add(path);
        continue;
      }

      assert.ok(existsSync(join(root, path)), `${script} names ${path}, which is missing`);
    }
  }

  // An exemption nobody uses any more is a name that was renamed away: drop it from the list.
  assert.deepEqual(
    [...ARCHIVE_ONLY].filter((path) => !used.has(path)),
    [],
  );

  for (const path of ARCHIVE_ONLY) {
    assert.equal(
      existsSync(join(root, path)),
      false,
      `${path} exists here: it is not archive-only`,
    );
  }
});
