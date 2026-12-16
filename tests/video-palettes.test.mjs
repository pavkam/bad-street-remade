import assert from 'node:assert/strict';
import test from 'node:test';
import { FILE_RGB, GAME_RGB } from '../dist/game/rendering/video-format.js';
import { ORIGINAL_EGA_PALETTE, rgbiOfEgaRegister } from './adapters/ega-registers.mjs';

test('the game colours are the RGBI colours of the original palette registers', () => {
  assert.deepEqual(
    GAME_RGB,
    ORIGINAL_EGA_PALETTE.map((register) => FILE_RGB[rgbiOfEgaRegister(register)]),
  );
});

test('every RGBI colour is distinct so a game colour names its RGBI index', () => {
  assert.equal(new Set(FILE_RGB).size, FILE_RGB.length);
});
