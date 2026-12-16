import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { gamePalette } from '../tools/build/game-palette.mjs';
import palette from '../dist/game/rendering/compiled-palette.js';
import { Ink } from '../dist/game/rendering/palette.js';

const file = JSON.parse(readFileSync('assets/graphics/palette.json', 'utf8'));

test('the game draws with the 256 colours of the palette file', async () => {
  assert.equal(palette.colours.length, 256);
  assert.deepEqual([...palette.colours], await gamePalette(process.cwd()));
});

test('the named colours are the first sixteen entries of the palette file, in its order', () => {
  assert.deepEqual(
    Object.keys(Ink),
    file.colours.slice(0, 16).map(({ name }) => name),
  );
  assert.deepEqual(Object.values(Ink), [...Array(16).keys()]);
});

test('the transparent index is the one the file states, and shows black', () => {
  assert.equal(palette.transparent, file.transparent);
  assert.equal(palette.colours[palette.transparent], 0);
});
