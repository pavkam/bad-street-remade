import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { gamePalette } from '../tools/game-palette.mjs';
import { Ink, PALETTE, TRANSPARENT } from '../dist/game/rendering/palette.js';

const file = JSON.parse(readFileSync('assets/graphics/palette.json', 'utf8'));

test('the game draws with the 256 colours of the palette file', async () => {
  assert.equal(PALETTE.length, 256);
  assert.deepEqual([...PALETTE], await gamePalette(process.cwd()));
});

test('the named colours are the first sixteen entries of the palette file, in its order', () => {
  assert.deepEqual(
    Object.keys(Ink),
    file.colours.slice(0, 16).map(({ name }) => name),
  );
  assert.deepEqual(Object.values(Ink), [...Array(16).keys()]);
});

test('the transparent index is the one the file states, and shows black', () => {
  assert.equal(TRANSPARENT, file.transparent);
  assert.equal(PALETTE[TRANSPARENT], 0);
});
