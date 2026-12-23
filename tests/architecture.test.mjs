import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import { dirname, relative, resolve } from 'node:path';
import { FAMILIES } from '../dist/units/families.js';
import { PLAYER_KIND } from '../dist/units/index.js';

function files(directory) {
  return readdirSync(directory, { withFileTypes: true }).flatMap((entry) =>
    entry.isDirectory() ? files(resolve(directory, entry.name)) : [resolve(directory, entry.name)],
  );
}

test('the page carries the game and its streets, and neither the lab nor the test hosts', () => {
  const { sources } = JSON.parse(readFileSync('dist/browser-bundle.js.map', 'utf8'));
  const inputs = sources.map((source) =>
    relative('.', resolve('dist', source)).replaceAll('\\', '/'),
  );

  for (const file of [
    'src/game/game.ts',
    'src/rendering/surface.ts',
    'src/streets/street-one.ts',
    'src/units/unit.ts',
    'src/units/player.ts',
  ]) {
    assert.ok(inputs.includes(file), file);
  }

  assert.ok(inputs.some((source) => source.startsWith('assets/graphics/panoramas/')));

  for (const outside of ['punch-lab/', 'src/testing/', 'tests/', 'assets/graphics/city/']) {
    assert.deepEqual(
      inputs.filter((source) => source.includes(outside)),
      [],
      outside,
    );
  }

  assert.match(
    readFileSync('index.html', 'utf8'),
    /browserGame\(\);\s+await page\.initialize\(\);\s+void page\.start\(\);/,
  );
});

test('the game draws its chances from the random source of the browser', () => {
  assert.match(readFileSync('src/utils.ts', 'utf8'), /Math\.random\(\)/);
});

test('street scripts leave the game loop, presentation and live units to their host', () => {
  for (const file of files('src/streets')) {
    const source = readFileSync(file, 'utf8');

    for (const [, from] of source.matchAll(/from '([^']*)'/g)) {
      assert.doesNotMatch(from, /\/(?:game|playfield|lobby|hud|audio|sounds)\//, file);
    }
  }

  for (const file of files('src/units')) {
    assert.doesNotMatch(readFileSync(file, 'utf8'), /from '[^']*\/(?:streets|playfield)\//, file);
  }
});

test('units know nothing of the HUD, the lobby, the players, the session or the keyboard', () => {
  const outside = /from '(?:\.\.\/)+(?:hud\/|lobby\/|game\/)/;

  for (const file of files('src/units').filter((file) => file.endsWith('.ts'))) {
    assert.doesNotMatch(readFileSync(file, 'utf8'), outside, file);
  }
});

test('the root of src holds the browser host, asset declarations, geometry, parameters, timing and utilities', () => {
  const root = readdirSync('src', { withFileTypes: true }).filter((entry) => entry.isFile());

  assert.deepEqual(root.map(({ name }) => name).sort(), [
    'asset-modules.d.ts',
    'browser-game.ts',
    'compiled-artwork.d.ts',
    'compiled-font.d.ts',
    'compiled-sounds.d.ts',
    'geometry.ts',
    'parameters.ts',
    'timing.ts',
    'utils.ts',
  ]);
});

test('the keyboard only needs shared game types and keys', () => {
  const source = readFileSync('src/game/keyboard.ts', 'utf8');

  for (const [, from] of source.matchAll(/from '([^']*)'/g)) {
    assert.equal(from, './index.js');
  }
});

test('session rules depend only on game types, timing and utilities', () => {
  const source = readFileSync('src/game/session.ts', 'utf8');

  for (const [statement, from] of source.matchAll(/import [^;]*?from '([^']*)'/g)) {
    if (from === './index.js') {
      assert.match(statement, /^import type /);
    } else {
      assert.ok(['../utils.js', '../timing.js'].includes(from), from);
    }
  }
});

test('the rendering system knows nothing of what it shows', () => {
  for (const file of files('src/rendering')) {
    assert.doesNotMatch(readFileSync(file, 'utf8'), /from '\.\.\//, file);
  }
});

test('only the rendering system meets the pixels of the screen', () => {
  for (const file of files('src').filter((file) => file.endsWith('.ts'))) {
    const path = relative('.', file);

    // The testing host keeps a copy of the presented picture.
    if (!/^src\/(?:rendering|testing)/.test(path)) {
      assert.doesNotMatch(readFileSync(file, 'utf8'), /\.pixels\b/, path);
    }
  }
});

test('unit behavior is built from object factories and functions', () => {
  for (const file of files('src/units').filter((file) => file.endsWith('.ts'))) {
    assert.doesNotMatch(readFileSync(file, 'utf8'), /^\s*(?:export )?(?:abstract )?class\s/m, file);
  }
});

test('units can request moves without controlling the street or deciding who is present', () => {
  for (const file of files('src/units').filter((file) => file.endsWith('.ts'))) {
    assert.doesNotMatch(
      readFileSync(file, 'utf8'),
      /\.(?:spawn|inPlay|admit|hasPlaceFor|advanceTimeouts)\s*\(|\b(?:UnitSpawner|StreetUnits|EncounterHost|redrawLives)\b/,
      file,
    );
  }

  // demo-player.ts may: it looks at the units on the street, as a person at the keyboard does.
  for (const file of ['src/game/game.ts', 'src/game/stage-play.ts']) {
    assert.doesNotMatch(readFileSync(file, 'utf8'), /\.(?:units|encounter|camera|spawner)\b/, file);
  }
});

test('an enemy that uses another enemy brings it along', async () => {
  // The bomb drop is Shorty without a picture: it plays his script and never meets him.
  const exceptions = new Set(['bomb-drop imports shorty']);
  const seen = new Set();
  const enemies = resolve('src/units/enemies');
  const declared = async (name) =>
    Object.values(await import(`../dist/units/enemies/${name}.js`)).find(
      (value) => value?.kinds && value.name === name,
    );

  for (const file of files(enemies).filter((file) => file.endsWith('.ts'))) {
    const name = relative(enemies, file).replace(/\.ts$/, '');

    for (const [, path] of readFileSync(file, 'utf8').matchAll(/from '(\.[^']+)\.js'/g)) {
      const imported = relative(enemies, resolve(dirname(file), path));
      const other = imported.startsWith('..') ? undefined : await declared(imported);

      if (!other) {
        continue;
      }

      const edge = `${name} imports ${imported}`;

      seen.add(edge);
      assert.ok(
        exceptions.has(edge) || (await declared(name))?.companions?.includes(other),
        `${edge}: list it in companions, or every street has to name both`,
      );
    }
  }

  for (const exception of exceptions) {
    assert.ok(seen.has(exception), `${exception}: no longer so`);
  }
});

test('the playfield, the HUD, the game and the lobby name no kind of unit but the player', () => {
  const kinds = FAMILIES.flatMap((family) => Object.keys(family.kinds)).filter(
    (kind) => kind !== PLAYER_KIND,
  );
  const named = new RegExp(`(['"\`])(?:${kinds.join('|')})\\1`, 'g');

  // What sets a unit apart belongs in its declaration, where a new one can state it too.
  for (const file of ['playfield', 'hud', 'game', 'lobby'].flatMap((part) =>
    files(`src/${part}`),
  )) {
    assert.deepEqual(readFileSync(file, 'utf8').match(named) ?? [], [], file);
  }
});

test('the game delegates move selection and the playfield works without concrete enemies', () => {
  for (const file of [...files('src/game'), ...files('src/playfield')]) {
    const source = readFileSync(file, 'utf8');

    assert.doesNotMatch(source, /from '[^']*\/units\/player\/(?:actions|reactions)\//, file);
    assert.doesNotMatch(source, /from '[^']*\/units\/enemies\/(?!index\.js)/, file);
  }

  for (const file of files('src/units/enemies')) {
    assert.doesNotMatch(readFileSync(file, 'utf8'), /from '[^']*\/player\//, file);
  }
});
