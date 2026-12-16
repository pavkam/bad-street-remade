import assert from 'node:assert/strict';
import test from 'node:test';
import { gamePalette } from '../tools/game-palette.mjs';
import { GAME_RGB } from '../dist/game/rendering/video-format.js';

test('the palette file holds 256 colours, the first sixteen the game draws with', async () => {
  const palette = await gamePalette(process.cwd());

  assert.equal(palette.length, 256);
  assert.deepEqual(palette.slice(0, GAME_RGB.length), [...GAME_RGB]);
  assert.equal(palette[255], 0);
});
