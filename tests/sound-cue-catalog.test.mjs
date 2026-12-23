import assert from 'node:assert/strict';
import { readdirSync } from 'node:fs';
import test from 'node:test';

test('every sound stands in the file of its name, and the index gives them all', async () => {
  const index = await import('../dist/sounds/index.js');
  const files = readdirSync('dist/sounds').filter((path) => path.endsWith('.js'));

  for (const file of files.filter((path) => path !== 'index.js')) {
    const [[name, sound], ...others] = Object.entries(await import(`../dist/sounds/${file}`));

    assert.deepEqual(others, [], `${file} is one sound`);
    assert.equal(index[name], sound, `${file} is in the index`);
    assert.equal(`${name.replace(/[A-Z]/g, (letter) => `-${letter.toLowerCase()}`)}.js`, file);
  }

  assert.equal(Object.keys(index).length, files.length - 1);
});
