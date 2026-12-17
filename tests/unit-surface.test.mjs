import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';

// docs/authoring-enemies.md lists what a new enemy can use; this keeps the lists and the classes in
// step. Unit has parts marked by comments: hooks, verbs, the family checks; the engine side is its base
// class, UnitEngine. Character (who lives) and Enemy add verbs of their own under the same comment.
const read = (path) => readFileSync(new URL(path, import.meta.url), 'utf8');
const SOURCE = read('../src/units/unit.ts');
const DOC = read('../docs/authoring-enemies.md');
const VERBS = '// ---- The verbs';
/** The verbs a class adds to its base: what follows the comment, to the end of the file. */
const addedVerbs = (path) => sourceMembers(read(path).split(VERBS)[1]);

function sourceMembers(text, modifiers = /(?:protected |abstract (?:override )?)*/) {
  return [...text.matchAll(new RegExp(`^ {2}${modifiers.source}\\*?([a-zA-Z]+)\\(`, 'gm'))].map(
    (match) => match[1],
  );
}

/** A hook of Unit may be the engine's own, overridden (`initialBehavior` reads `starts`). */
function actorMembers(from, to) {
  return sourceMembers(
    SOURCE.split(from)[1].split(to)[0],
    /(?:protected |override |abstract (?:override )?)*/,
  );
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
      sorted(sourceMembers(read(path).split('export abstract class')[1].split(VERBS)[0])),
      path,
    );
  }
});
