import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';

// docs/authoring-enemies.md lists the hooks and the verbs of Actor; this keeps that list and the
// class in step. The class source has three parts, marked by comments: hooks, verbs, engine side.
const SOURCE = readFileSync(new URL('../src/game/actors/actor.ts', import.meta.url), 'utf8');
const DOC = readFileSync(new URL('../docs/authoring-enemies.md', import.meta.url), 'utf8');

function sourceMembers(from, to) {
  const part = SOURCE.split(from)[1].split(to)[0];

  return [...part.matchAll(/^ {2}(?:abstract )?\*?([a-zA-Z]+)\(/gm)].map((match) => match[1]);
}

function documentedList(label) {
  const line = DOC.split('\n').find((text) => text.startsWith(`- **${label}:**`));

  assert.ok(line, `the doc lists the ${label}`);

  return [...line.matchAll(/`([a-zA-Z]+)`/g)].map((match) => match[1]);
}

test('the documented hooks are the hooks of Actor', () => {
  assert.deepEqual(
    documentedList('Hooks'),
    sourceMembers('// ---- The hooks', '// ---- The verbs'),
  );
});

test('the documented verbs are the verbs of Actor', () => {
  assert.deepEqual(
    documentedList('Verbs'),
    sourceMembers('// ---- The verbs', '// ---- The engine side'),
  );
});
