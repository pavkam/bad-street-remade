import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs';
import { dirname, join, relative, resolve } from 'node:path';
import test from 'node:test';
import { fileURLToPath } from 'node:url';

// Inspect paths in tools without executing their command-line entry points.
const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');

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

const scripts = scriptsUnder('tools');

// A specifier with a ${} in it names a file the script makes itself (tools/build/build-page.mjs): not checked.
const IMPORT = /(?:\bfrom\s*|\bimport\s*\(\s*)['"](\.{1,2}\/[^'"$]+)['"]/g;
const PATH_LITERAL =
  /['"`]((?:assets|tests|tools|src|docs)\/[A-Za-z0-9_\-./]+\.[A-Za-z0-9]+)['"`]/g;

test('the scripts are found', () => {
  for (const script of [
    'build/build.mjs',
    'gates/verify.mjs',
    'gates/artwork-check.mjs',
    'motion/index.mjs',
  ]) {
    assert.ok(scripts.includes(`tools/${script}`), script);
  }
});

test('every tool parses', () => {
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

test('every project path a tool names as a literal exists', () => {
  for (const script of scripts) {
    const text = readFileSync(join(root, script), 'utf8');

    for (const [, path] of text.matchAll(PATH_LITERAL)) {
      assert.ok(existsSync(join(root, path)), `${script} names ${path}, which is missing`);
    }
  }
});
