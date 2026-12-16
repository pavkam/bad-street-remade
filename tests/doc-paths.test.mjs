import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { existsSync, readFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import test from 'node:test';

// The project docs name files and directories in backticks and links. A path that no longer exists
// is a stale doc, so this fails with the doc, the line and the missing path.
const tracked = execFileSync('git', ['ls-files'], { encoding: 'utf8' }).split('\n').filter(Boolean);
// Every tracked Markdown file: the docs, the README and AGENTS.md, and the READMEs beside the tools,
// the tests and the assets. The task tracker's own notes (.tasks/) are not documentation.
// The log of removed routines names files that no longer exist (and files of the evidence tag), by
// design, so it is the one document that is not held to this check.
const HISTORICAL_LOG = 'docs/evidence/removed-actor-routines.md';
const docs = tracked.filter(
  (file) => file.endsWith('.md') && !file.startsWith('.tasks/') && file !== HISTORICAL_LOG,
);
const TOP_LEVEL_DIRECTORIES = /^(?:src|tests|docs|assets|tools)\//;
const FILE_EXTENSION = /\.(?:ts|mjs|js|json|md|html|bmp|png|score|patches|css)$/;

/**
 * Whether a backticked span names a repository path: a file name with an extension, a directory
 * ending in a slash, or a path under a top-level directory. Placeholders such as street-NN are not.
 */
function looksLikePath(span) {
  if (/[\s*<>{}$|=()]|NN/.test(span) || /^(?:https?:|#|-)/.test(span) || /^\.\w+$/.test(span)) {
    return false;
  }

  return FILE_EXTENSION.test(span) || span.endsWith('/') || TOP_LEVEL_DIRECTORIES.test(span);
}

/** A path exists when it is in the working tree or is the tail of a tracked path (docs shorten them). */
function exists(path, from) {
  const bare = path.replace(/\/$/, '');

  return (
    existsSync(path) ||
    existsSync(resolve(from, path)) ||
    tracked.some((file) => file === bare || file.endsWith(`/${bare}`) || file.includes(`/${bare}/`))
  );
}

function referencedPaths(doc) {
  const text = readFileSync(doc, 'utf8');
  const found = [];

  text.split('\n').forEach((line, index) => {
    for (const [, span] of line.matchAll(/`([^`]+)`/g)) {
      if (looksLikePath(span)) {
        found.push({ line: index + 1, path: span.replace(/:\d+(?:-\d+)?$/, ''), from: '.' });
      }
    }

    for (const [, target] of line.matchAll(/\]\(([^)\s]+)\)/g)) {
      if (!/^(?:https?:|mailto:|#)/.test(target)) {
        found.push({ line: index + 1, path: target.replace(/#.*$/, ''), from: dirname(doc) });
      }
    }
  });

  return found;
}

for (const doc of docs) {
  test(`${doc} names only paths that exist`, () => {
    const missing = referencedPaths(doc)
      .filter(({ path, from }) => !exists(path, from))
      .map(({ line, path }) => `${doc}:${String(line)} ${path}`);

    assert.deepEqual(missing, []);
  });
}
