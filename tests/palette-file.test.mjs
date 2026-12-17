import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { gamePalette } from '../tools/build/game-palette.mjs';
import palette from '../dist/game/rendering/compiled-palette.js';
import { GameParameters } from '../dist/game/parameters.js';

const file = JSON.parse(readFileSync('assets/graphics/palette.json', 'utf8'));

test('the game draws with the 256 colours of the palette file', async () => {
  assert.equal(palette.colours.length, 256);
  assert.deepEqual([...palette.colours], await gamePalette(process.cwd()));
});

test('the colours the game paints itself are those the palette file names so', () => {
  const { ground, text, highlight } = GameParameters.colours;

  assert.deepEqual(
    [ground, text, highlight].map(
      (rgb) => file.colours.find((colour) => Number.parseInt(colour.rgb.slice(1), 16) === rgb).name,
    ),
    ['blue', 'yellow', 'white'],
  );
});

test('the transparent index is the one the file states, and shows black', () => {
  assert.equal(palette.transparent, file.transparent);
  assert.equal(palette.colours[palette.transparent], 0);
});
