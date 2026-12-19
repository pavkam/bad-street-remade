import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';

// Compare the guide with the hooks and moves on the unit objects.
const read = (path) => readFileSync(new URL(path, import.meta.url), 'utf8');
const SOURCE = read('../src/units/unit.ts');
const DOC = read('../docs/authoring-enemies.md');
const VERBS = '// ---- The verbs';
/** Shared moves follow the marker in each object factory. */
const addedVerbs = (path) => sourceMembers(read(path).split(VERBS)[1] ?? '');

function sourceMembers(text) {
  return [...text.matchAll(/^ {4}\*?([a-zA-Z]+)(?:\(|: \w+\.\w+,)/gm)].map((match) => match[1]);
}

function actorMembers(from, to) {
  return sourceMembers(SOURCE.split(from)[1].split(to)[0]);
}

/** The lower-case names in backticks of a stretch of the guide (calls only, or a bare name too). */
function documentedNames(text, callsOnly = false) {
  const pattern = callsOnly ? /`([a-z][a-zA-Z]+)\([^`]*\)`/g : /`([a-z][a-zA-Z]+)(?:\([^`]*\))?`/g;

  return [...text.matchAll(pattern)].map((match) => match[1]);
}

const sorted = (names) => [...new Set(names)].sort();

test('the documented hooks are the hooks of Unit', () => {
  const line = DOC.split('\n').find((text) => text.startsWith('- **Hooks:**'));

  assert.ok(line, 'the guide lists the hooks');
  assert.deepEqual(documentedNames(line), actorMembers('// ---- The hooks', VERBS));
});

test('the four verb groups of the guide are the verbs an enemy has', () => {
  const groups = DOC.split('_Show and move_')[1].split('\n`Enemy` (')[0];

  for (const heading of [
    '_Act on others and on the world_',
    '_Decide and react_',
    '_End the action_',
  ]) {
    assert.ok(groups.includes(heading), `the guide has the group ${heading}`);
  }

  assert.deepEqual(
    sorted(documentedNames(groups, true)),
    sorted([
      ...actorMembers(VERBS, '// ---- For the family checks'),
      ...addedVerbs('../src/units/character.ts'),
      ...addedVerbs('../src/units/enemies/enemy.ts'),
      // The engine's own, which a move may call.
      'setAsideAction',
    ]),
  );
});

test('the guide lists what Enemy, Fighter and Projectile add', () => {
  const paragraph = DOC.split('\n').find((line) => line.startsWith('`Enemy` ('));

  assert.ok(paragraph, 'the guide has the paragraph');

  const [enemy, rest] = paragraph.split('`Fighter` (');
  const [fighter, projectile] = rest.split('`Projectile` (');

  for (const [documented, path] of [
    [enemy, '../src/units/enemies/enemy.ts'],
    [fighter, '../src/units/enemies/fighter.ts'],
    [projectile, '../src/units/projectiles/projectile.ts'],
  ]) {
    assert.deepEqual(
      sorted(documentedNames(documented)),
      sorted(
        [
          ...read(path)
            .split('export interface ')[1]
            .split('\n}')[0]
            .matchAll(/^ {2}(\w+)\(/gm),
        ]
          .map((match) => match[1])
          .filter((name) => !addedVerbs(path).includes(name)),
      ),
      path,
    );
  }
});
