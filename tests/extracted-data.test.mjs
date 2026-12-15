import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { GameComponents } from '../dist/game/components.js';

import { originalScoreRecords } from './audio-cues/catalog.mjs';
import { loadRuntimeArtwork } from './adapters/artwork.mjs';
import { scoreOf, setScore } from './adapters/session-probe.mjs';

const hash = (bytes) => createHash('sha256').update(bytes).digest('hex');

test('native starting records own their state and retain the original gameplay defaults', () => {
  const first = new GameComponents();
  const second = new GameComponents();

  assert.equal(first.audio.soundEnabled, true);
  assert.equal(first.audio.musicEnabled, true);
  assert.deepEqual(
    first.entities.items.map((actor) => actor.health),
    [0, 0, 0, 0, 0],
  );
  first.entities.items[0].health = 9;
  setScore(first.session.active, 0x12);
  assert.notEqual(first.entities.items[0], second.entities.items[0]);
  assert.equal(scoreOf(second.session.active), 0);
});

// The archived soundtrack check verified these notes, instruments, durations, repeats and
// destinations independently against the original content. Canonicalize field order for hashing.
test('music retains its note patterns and track commands', async () => {
  const { NOTE_PATTERNS, SOUND_TRACKS } = await originalScoreRecords('.');

  assert.equal(
    hash(
      JSON.stringify(NOTE_PATTERNS, [
        'kind',
        'instrument',
        'note',
        'octave',
        'duration',
        'articulation',
      ]),
    ),
    '970887d1da94a24ed3654435572aecf7774483a922d5233de9e94570fa0114da',
  );
  assert.equal(
    hash(JSON.stringify(SOUND_TRACKS, ['kind', 'pattern', 'cursor', 'count'])),
    'f96fc508881296d9e413d419f437c17d75f22025216a97d7eff27b0dc4761f3b',
  );
});

test('the publisher splash and both title pictures match the frozen opening displays', () => {
  const artwork = loadRuntimeArtwork();

  assert.deepEqual(readdirSync('assets/graphics').sort(), [
    'font.bmp',
    'panoramas',
    'splash.bmp',
    'sprites',
    'title-cga.bmp',
    'title-ega.bmp',
  ]);

  // The frozen hash is of the original display memory: two interleaved banks, eight pixels a byte.
  const memory = new Uint8Array(16384);

  assert.equal(artwork.splash.length, 640 * 200);

  for (let y = 0; y < 200; y++) {
    for (let x = 0; x < 640; x++) {
      memory[Math.floor(y / 2) * 80 + (y % 2) * 8192 + (x >> 3)] |=
        artwork.splash[y * 640 + x] << (7 - (x % 8));
    }
  }

  assert.equal(hash(memory), 'bdaa8291d2500d6cce34f64e1aa1700cbda1be190af2cf008b21b33ac19e069c');
  assert.equal(
    hash(artwork.title.cga.pixels),
    '9bed78022ad9baecce8a017625231cec9210a426dd312bdbed16556ee21559c9',
  );
  assert.equal(
    hash(artwork.title.ega.pixels),
    '722608e7e34f3ea3e79ef6c6778be0ca799894efd0c108cdce2711add27b27c2',
  );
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
