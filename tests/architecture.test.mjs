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

  const random = readFileSync('src/game/components.ts', 'utf8');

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

  assert.ok(inputs.includes('src/game/controller.ts'));
  assert.ok(inputs.includes('src/game.ts'));
  assert.ok(inputs.includes('src/resources.ts'));
  assert.ok(inputs.includes('src/game/rendering/panorama.ts'));
  assert.ok(inputs.some((source) => source.endsWith('/compiled-street-lengths.js')));
  assert.ok(inputs.every((source) => !source.includes('assets/graphics/city/')));
  assert.match(readFileSync('index.html', 'utf8'), /BrowserGame\.fromDocument\(\)\.initialize\(\)/);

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
    assert.ok(inputs.includes(`src/scenarios/street-${name}.ts`));
  }

  const stages = readFileSync('src/game/streets/stage.ts', 'utf8');

  assert.doesNotMatch(
    stages,
    /StageStep|legacy|stageScriptCursor|savedReturn|progressSnapshot|Bytecode/,
  );
  assert.ok(inputs.includes('src/game/scripting.ts'));
  assert.ok(inputs.includes('src/game/actors/player/actor.ts'));

  for (const name of [
    'mafioso',
    'basket-baller',
    'mafioso-blade',
    'granny',
    'gorilla',
    'bulldog',
    'karate-guy',
    'gorilla-attack',
    'karate-hands',
    'basketball',
    'fatty',
    'speech-bubble',
    'motorcyclist',
  ]) {
    const squash = (text) => text.replace(/[^a-z]/g, '');

    assert.ok(
      inputs.some(
        (file) =>
          file.startsWith('src/game/actors/') &&
          (squash(file).includes(squash(name)) ||
            file.startsWith(`src/game/actors/${name.split('-')[0]}/`)),
      ),
      name,
    );
  }

  for (const file of files('src/game').filter((file) => file.endsWith('.ts'))) {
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

  assert.doesNotMatch(
    readFileSync('src/game/scripting.ts', 'utf8'),
    /ScriptResponse|ScriptDecision|currentStep/,
  );
  assert.doesNotMatch(
    readFileSync('src/game/streets/encounter.ts', 'utf8'),
    /LevelStep|private perform|export function spawn/,
  );

  for (const file of files('src/game/actors').filter((file) => file.endsWith('.ts'))) {
    assert.doesNotMatch(
      readFileSync(file, 'utf8'),
      /\byield\s+(?:\{|content\b)|BehaviorActor|ActorRules|chooseCommand|chooseBehavior|\bcommands\s*[:=]|\b(?:baseCommand|previousCommand|aiCommand|pendingCommand|requestKind|commandInterrupt|interruptedCommand|storedLinkedCommand)\b/,
      file,
    );
  }

  const actor = readFileSync('src/game/actors/props/speech-bubble-actor.ts', 'utf8');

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
    'src/browser.ts',
    'src/browser',
    'src/formats',
    'dist/browser.js',
    'dist/browser',
    'dist/formats',
    'src/game/assets/resources.ts',
    'src/data/resources.ts',
    'dist/game/assets/resources.js',
    'dist/data/resources.js',
    'src/game/actors/behavior.ts',
    'src/game/actors/rules.ts',
    'src/game/actors/commands.ts',
    'src/game/actors/scripts',
    'src/data/stage-scripts.ts',
    'src/data/stages.ts',
    'dist/data/stages.js',
    'src/data/action-scripts.ts',
    'src/data/command-actions.ts',
    'dist/data/action-scripts.js',
    'src/game/entities/action-script.ts',
    'src/game/entities/callback-map.ts',
    'src/game/entities/callbacks.ts',
    'dist/data/stage-scripts.js',
    'src/data/scripts.ts',
    'src/data/tables.ts',
    'src/formats/original-image.ts',
    'src/formats/original-components.ts',
    'src/platform',
    'dist/platform',
    'src/game/recovered',
    'src/game/native-runtime.ts',
    'dist/game/native-runtime.js',
    'dist/game/recovered',
  ]) {
    assert.equal(existsSync(stale), false, stale);
  }
});
