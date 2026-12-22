import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { relative, resolve } from 'node:path';

function files(directory) {
  return readdirSync(directory, { withFileTypes: true }).flatMap((entry) =>
    entry.isDirectory() ? files(resolve(directory, entry.name)) : [resolve(directory, entry.name)],
  );
}

test('production functions and browser dependencies contain no CPU execution scaffold', () => {
  const forbidden =
    /\b(?:NativeRuntime|NativeTransfer|NativeYield|GameContext|Registers|Flags|executionPoint|stringOperation|registerNativeRoutine)\b|\.registers\b|\.flags\b/;

  for (const file of files('src').filter((file) => file.endsWith('.ts'))) {
    const source = readFileSync(file, 'utf8');

    assert.equal(forbidden.test(source), false, file);
    assert.equal(
      /\b(?:StageDefinition|GameResources|ResourceId|ARTWORK_RESOURCES|ResourceErrors|ResourceRead|ByteField|WordField|ByteArrayField|PackedGameData|GameState|OriginalAssetImage)\b|definitions\.stages\b|\b(?:readByte|readWord|writeByte|writeWord)\s*\(|\baddress\s*:/.test(
        source,
      ),
      false,
      file,
    );

    if (file.includes('/game/')) {
      assert.equal(/\.bind\(\s*0x|\.bindBuffer\(/.test(source), false, file);
    }
  }

  const random = readFileSync('src/utils.ts', 'utf8');

  assert.match(random, /Math\.random\(\)/);
  assert.doesNotMatch(random, /seed|LFSR|feedback/i);
  assert.doesNotMatch(
    readFileSync('dist/browser-bundle.js', 'utf8'),
    /AudioWorkletProcessor|loadSquareWave|writeGate|readGate/,
  );

  const sourceMap = JSON.parse(readFileSync('dist/browser-bundle.js.map', 'utf8'));
  const inputs = sourceMap.sources.map((source) =>
    relative('.', resolve('dist', source)).replaceAll('\\', '/'),
  );

  assert.ok(inputs.includes('src/game/game.ts'));
  assert.ok(inputs.every((source) => !source.includes('punch-lab/')));
  assert.ok(inputs.every((source) => !source.startsWith('src/testing/')));
  assert.ok(inputs.includes('src/rendering/surface.ts'));
  assert.ok(inputs.some((source) => source.endsWith('assets/graphics/panoramas/pizza-shop.png')));
  assert.ok(inputs.every((source) => !source.includes('assets/graphics/city/')));
  assert.match(
    readFileSync('index.html', 'utf8'),
    /browserGame\(\);\s+await page\.initialize\(\);\s+void page\.start\(\);/,
  );

  for (const name of [
    'one',
    'two',
    'three',
    'four',
    'five',
    'six',
    'seven',
    'eight',
    'nine',
    'ten',
  ]) {
    assert.ok(inputs.includes(`src/streets/street-${name}.ts`));
  }

  const stages = [...files('src/streets/engine'), 'src/playfield/encounter.ts']
    .map((file) => readFileSync(file, 'utf8'))
    .join('\n');

  assert.doesNotMatch(
    stages,
    /StageStep|legacy|stageScriptCursor|savedReturn|progressSnapshot|Bytecode/,
  );
  assert.ok(inputs.includes('src/units/unit.ts'));
  assert.ok(inputs.includes('src/units/player.ts'));

  for (const name of [
    'thug',
    'dribbler',
    'granny',
    'gorilla',
    'bulldog',
    'black-belt',
    'bruiser',
    'speech-bubble',
    'biker',
  ]) {
    const squash = (text) => text.replace(/[^a-z]/g, '');

    assert.ok(
      inputs.some(
        (file) =>
          file.startsWith('src/units/') &&
          (squash(file).includes(squash(name)) ||
            file.startsWith(`src/units/${name.split('-')[0]}/`)),
      ),
      name,
    );
  }

  for (const file of files('src').filter((file) => file.endsWith('.ts'))) {
    assert.doesNotMatch(
      readFileSync(file, 'utf8'),
      /ACTION_SCRIPTS|ActionStep|CallbackName|resolveCallback|scriptCursor|scriptFlags|scriptLoopCounter|returnScript|interruptedScript|callbackBanks|scriptBase/,
      file,
    );
  }

  for (const file of files('src').filter((file) => file.endsWith('.ts'))) {
    assert.doesNotMatch(
      readFileSync(file, 'utf8'),
      /\bKind\d{2}|\bkind\d{2}|kind_\d{2}|sprites\/role-\d+/,
    );
  }

  for (const name of ['unit', 'unit-script', 'action-script', 'reactions']) {
    assert.doesNotMatch(
      readFileSync(`src/units/${name}.ts`, 'utf8'),
      /ScriptResponse|ScriptDecision|currentStep/,
      name,
    );
  }

  assert.doesNotMatch(stages, /LevelStep|private perform|export function spawn/);

  for (const file of files('src/units').filter((file) => file.endsWith('.ts'))) {
    assert.doesNotMatch(
      readFileSync(file, 'utf8'),
      /\byield\s+(?:\{|content\b)|BehaviorActor|ActorRules|chooseCommand|chooseBehavior|\bcommands\s*[:=]|\b(?:baseCommand|previousCommand|aiCommand|pendingCommand|requestKind|commandInterrupt|interruptedCommand|storedLinkedCommand)\b/,
      file,
    );
  }

  const actor = readFileSync('src/units/props/speech-bubble.ts', 'utf8');

  assert.doesNotMatch(
    actor,
    /ACTION_SCRIPTS|ActionStep|scriptCursor|scriptFlags|scriptLoopCounter|resolveCallback/,
  );

  for (const input of inputs) {
    assert.ok(
      !/test-data-codecs|verification\/(?:data-codecs|levels|actors)|tests\/|original-components|game-data|game-scripts|game-music|game-backgrounds|reference-template|abi-reference|recovered\/|native-runtime|registers\.ts|arithmetic\.ts|dos-bios|memory\.ts/.test(
        input,
      ),
      input,
    );
  }

  for (const stale of [
    'src/game.ts',
    'src/page.ts',
    'src/page',
    'dist/page',
    'src/testing.ts',
    'src/browser.ts',
    'src/browser',
    'src/formats',
    'dist/browser.js',
    'dist/browser',
    'dist/formats',
    'src/assets/resources.ts',
    'src/data/resources.ts',
    'dist/assets/resources.js',
    'dist/data/resources.js',
    'src/actors',
    'src/units/behavior.ts',
    'src/units/rules.ts',
    'src/units/commands.ts',
    'src/units/scripts',
    'src/data/stage-scripts.ts',
    'src/data/stages.ts',
    'dist/data/stages.js',
    'src/data/action-scripts.ts',
    'src/data/command-actions.ts',
    'dist/data/action-scripts.js',
    'src/slots/action-script.ts',
    'src/slots/callback-map.ts',
    'src/slots/callbacks.ts',
    'src/playfield/slots.ts',
    'src/playfield/roster.ts',
    'dist/data/stage-scripts.js',
    'src/data/scripts.ts',
    'src/data/tables.ts',
    'src/formats/original-image.ts',
    'src/formats/original-components.ts',
    'src/platform',
    'dist/platform',
    'src/recovered',
    'src/native-runtime.ts',
    'dist/native-runtime.js',
    'dist/recovered',
  ]) {
    assert.equal(existsSync(stale), false, stale);
  }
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

  for (const file of ['src/game/game.ts', 'src/game/stage-play.ts']) {
    assert.doesNotMatch(readFileSync(file, 'utf8'), /\.(?:units|encounter|camera|spawner)\b/, file);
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
