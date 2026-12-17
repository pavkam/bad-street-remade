import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';

// docs/authoring-enemies.md lists what a new enemy can use; this keeps the lists and the classes in
// step. Actor has parts marked by comments: hooks, verbs, the family checks; the engine side is its base class, ActorEngine.
const read = (path) => readFileSync(new URL(path, import.meta.url), 'utf8');
const SOURCE = read('../src/units/actor.ts');
const DOC = read('../docs/authoring-enemies.md');

function sourceMembers(text, modifiers = /(?:protected |abstract (?:override )?)*/) {
  return [...text.matchAll(new RegExp(`^ {2}${modifiers.source}\\*?([a-zA-Z]+)\\(`, 'gm'))].map(
    (match) => match[1],
  );
}

/** A hook of Actor may be the engine's own, overridden (`initialBehavior` reads `starts`). */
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

test('the documented hooks are the hooks of Actor', () => {
  const line = DOC.split('\n').find((text) => text.startsWith('- **Hooks:**'));

  assert.ok(line, 'the guide lists the hooks');
  assert.deepEqual(documentedNames(line), actorMembers('// ---- The hooks', '// ---- The verbs'));
});

test('the four verb groups of the guide are the verbs of Actor', () => {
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
    sorted(actorMembers('// ---- The verbs', '// ---- For the family checks')),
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
      sorted(sourceMembers(read(path).split('export abstract class')[1])),
      path,
    );
  }
});
