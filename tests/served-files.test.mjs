import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import { createHash } from 'node:crypto';

const hash = (bytes) => createHash('sha256').update(bytes).digest('hex');

test('the artwork folder holds the pictures the build reads and nothing else', () => {
  assert.deepEqual(readdirSync('assets/graphics').sort(), [
    'bubbles',
    'hud',
    'key-down.png',
    'key-gap.png',
    'key-hit-half.png',
    'key-hit-wide.png',
    'key-hit.png',
    'key-left.png',
    'key-up.png',
    'key.png',
    'keys.png',
    'menu-github.png',
    'menu.png',
    'panoramas',
    'pause.png',
    'scores-bubble.png',
    'scores.png',
    'splash.png',
    'sprites',
    'title.png',
    'won.png',
  ]);
});

test('the running server publishes the build and nothing outside it', async () => {
  const { spawn } = await import('node:child_process');
  const server = spawn(process.execPath, ['tools/build/serve.mjs'], {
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
      '/package.json',
      '/src/parameters.ts',
      '/dist/missing.js',
      '/dist/..%2fpackage.json',
      '/dist/%2e%2e%2fsrc/parameters.ts',
    ]) {
      const response = await fetch(`${url}${path}`);

      assert.equal(response.status, 404, path);
    }
  } finally {
    server.kill();
  }
});
