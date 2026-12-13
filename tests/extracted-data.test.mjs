import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { GameComponents } from '../dist/game/components.js';

const { globals: ORIGINAL_ACTOR_DEFAULTS } = JSON.parse(
  readFileSync('tools/verification/actors/actor-defaults.json'),
);

import { ACTION_STEPS } from '../.analysis/test-data-codecs/actors-action-programs.js';
import { STAGE_STEPS } from '../.analysis/test-data-codecs/stage-programs.js';
import { NOTE_PATTERNS, SOUND_TRACKS } from '../dist/data/music.js';

const origins = JSON.parse(readFileSync('analysis/native-data-origins.json'));
const schemas = JSON.parse(readFileSync('tools/verification/data-codecs/command-fields.json'));

import { ARTWORK_RESOURCES } from '../.analysis/test-data-codecs/resource-artwork.js';
import { loadRuntimeArtwork } from './artwork.mjs';

const executable = new Uint8Array(readFileSync('game/badstr.exe')).subarray(512);
const hash = (bytes) => createHash('sha256').update(bytes).digest('hex');

test('native starting records own their state and retain the original gameplay defaults', () => {
  const first = new GameComponents();
  const second = new GameComponents();

  assert.equal(first.audio.soundEnabled, executable[0x8d6c]);
  assert.equal(first.audio.musicEnabled, executable[0x8d6d]);
  assert.deepEqual(
    first.entities.items.map((actor) => actor.health),
    [...executable.subarray(0x75fd, 0x7602)],
  );
  first.entities.items[0].health = 9;
  first.session.active.score[0] = 12;
  assert.notEqual(first.entities.items[0], second.entities.items[0]);
  assert.equal(second.session.active.score[0], 0);
});

test('frozen action and stage records preserve original operands through direct references', () => {
  const callbackAddresses = new Map(
    Object.entries(origins.callbacks).map(([address, name]) => [name, Number(address)]),
  );
  const actionAddresses = new Map(
    ACTION_STEPS.map((step, index) => [step, origins.actions[index]]),
  );
  const stageAddresses = new Map(STAGE_STEPS.map((step, index) => [step, origins.stages[index]]));
  const word = (address) => executable[address] | (executable[address + 1] << 8);

  for (const [stage, steps, addresses] of [
    [false, ACTION_STEPS, actionAddresses],
    [true, STAGE_STEPS, stageAddresses],
  ]) {
    for (const instruction of steps) {
      assert.equal('address' in instruction, false);
      const address = addresses.get(instruction);
      let cursor = address;
      const encoded = executable[cursor++];
      const code = stage ? encoded : encoded & 127;

      if (!stage && encoded & 128) {
        assert.equal(instruction.motion, executable[cursor++]);
      }

      if (stage && code < 0xf3) {
        assert.equal(instruction.kind, 'spawn');
        assert.equal(instruction.descriptor, code);
      } else if (!stage && code < 0x61) {
        const record = executable[cursor++];

        assert.equal(instruction.kind, 'frame');
        assert.equal(instruction.frame, code);
        assert.equal(instruction.duration, record >>> 6 || 4);
        assert.equal(instruction.verticalDisplacement, record & 63);
      } else {
        for (const field of (stage ? schemas.stages : schemas.actions)[code]) {
          const [name, type] = field.split(':');
          const expected = type === 'word' ? word(cursor) : executable[cursor];
          const value = instruction[name];

          if (['target', 'replacement'].includes(name)) {
            assert.equal(addresses.get(value), expected);
          } else if (name === 'callback') {
            assert.equal(callbackAddresses.get(value), expected);
          } else if (value === 'interaction') {
            assert.equal(ORIGINAL_ACTOR_DEFAULTS.interactionDamage, expected);
          } else if (value === 'reward') {
            assert.equal(ORIGINAL_ACTOR_DEFAULTS.rewardThreshold, expected);
          } else {
            assert.equal(value, expected, `${address.toString(16)} ${name}`);
          }

          cursor += type === 'word' ? 2 : 1;
        }
      }

      if (!(stage ? code === 255 : [0x67, 0x69, 0x6b, 0x7c, 0x7f].includes(code))) {
        assert.equal(
          addresses.get(instruction.next),
          cursor,
          `continuation ${address.toString(16)}`,
        );
      }
    }
  }
});

test('musical patterns and command indices retain original notes, durations and loop destinations', () => {
  for (const [index, pattern] of NOTE_PATTERNS.entries()) {
    let cursor = origins.music.patterns[index].address;

    for (const event of pattern) {
      const encoded = executable[cursor++];

      if (encoded & 128) {
        assert.equal(event.kind, 'instrument');
        assert.equal(event.instrument, encoded & 127);
      } else {
        const duration = executable[cursor++];

        assert.equal(event.kind, 'note');
        assert.equal(event.note, encoded & 15);
        assert.equal(event.octave, (encoded & 112) >>> 4);
        assert.equal(event.duration, duration & 15);
        assert.equal(event.articulation, duration & 192);
      }
    }

    assert.equal(executable[cursor], 255);
  }

  for (const [index, commands] of SOUND_TRACKS.entries()) {
    const origin = origins.music.streams[index];

    for (const [commandIndex, command] of commands.entries()) {
      const address = origin.address + origin.positions[commandIndex];

      assert.equal(
        executable[address],
        { stop: 0, playPattern: 1, jump: 2, repeat: 3 }[command.kind],
      );

      if (command.kind === 'playPattern') {
        assert.equal(command.pattern, executable[address + 1]);
      }

      if (command.kind === 'jump' || command.kind === 'repeat') {
        assert.equal(origin.positions[command.cursor], executable[address + 1]);
      }

      if (command.kind === 'repeat') {
        assert.equal(command.count, executable[address + 2]);
      }
    }
  }
});

test('opening image adapters preserve original bytes while individual tile/sprite pixels are checked separately', () => {
  const artwork = loadRuntimeArtwork();

  assert.deepEqual(readdirSync('assets/graphics').sort(), [
    'city',
    'glyphs',
    'interface',
    'intro.bmp',
    'splash.bmp',
    'sprites',
  ]);

  for (const resource of Object.values(ARTWORK_RESOURCES)) {
    if (resource.key === 'tiles') {
      continue;
    }

    assert.equal(
      hash(artwork[resource.key]),
      hash(readFileSync(`game/${resource.originalName.toLowerCase()}`)),
      resource.key,
    );
  }
});

test('browser startup loads derived artwork and has no DOS executable dependency', () => {
  const browser = readFileSync('src/game.ts', 'utf8') + readFileSync('src/resources.ts', 'utf8');
  const bundle = readFileSync('dist/browser-bundle.js', 'utf8');
  const build = readFileSync('tools/build.mjs', 'utf8');
  const server = readFileSync('tools/serve.mjs', 'utf8');

  assert.doesNotMatch(browser, /\.exe\b|crypto\.subtle|new URL\([^)]*\.\.\/game\//i);
  assert.doesNotMatch(
    bundle,
    /badstr\.exe|8ac5b2f6a82de59ea939eda9a86454f060236d2d2c74d13bd8439d830577611b/i,
  );
  assert.doesNotMatch(build, /['"](?:\.\.\/)?game\/|extract-data/);
  assert.doesNotMatch(server, /\^game/);
});

test('the running server publishes derived artwork and refuses original file URLs', async () => {
  const { spawn } = await import('node:child_process');
  const server = spawn(process.execPath, ['tools/serve.mjs'], {
    env: { ...process.env, BADSTR_PORT: '0' },
    stdio: ['ignore', 'pipe', 'pipe'],
  });

  try {
    const url = await new Promise((resolve, reject) => {
      const timeout = setTimeout(() => reject(Error('Server did not start')), 10000);

      server.once('error', (error) => {
        clearTimeout(timeout);
        reject(error);
      });
      server.stdout.on('data', (data) => {
        const match = data.toString().match(/http:\/\/127\.0\.0\.1:\d+/);

        if (match) {
          clearTimeout(timeout);
          resolve(match[0]);
        }
      });
    });
    const page = await fetch(url);

    assert.equal(page.status, 200);

    const bundle = await fetch(`${url}/dist/browser-bundle.js`);

    assert.equal(bundle.status, 200);
    assert.equal(
      hash(new Uint8Array(await bundle.arrayBuffer())),
      hash(readFileSync('dist/browser-bundle.js')),
    );

    for (const path of [
      '/dist/assets/graphics/font.bin',
      '/dist/assets/graphics/sprites.bin',
      '/game/badstr.exe',
      '/game/brchr.bin',
      '/game/badst.doc',
      '/dist/..%2fgame/badstr.exe',
      '/dist/%2e%2e%2fgame/brchr.bin',
    ]) {
      const response = await fetch(`${url}${path}`);

      assert.equal(response.status, 404, path);
    }
  } finally {
    server.kill();
  }
});
