import assert from 'node:assert/strict';
import test from 'node:test';
import palette from '../dist/game/rendering/compiled-palette.js';
import { ORIGINAL_EGA_PALETTE, RGBI_RGB, rgbiOfEgaRegister } from './adapters/ega-registers.mjs';

test('the game colours are the RGBI colours of the original palette registers', () => {
  assert.deepEqual(
    palette.colours.slice(0, 16),
    ORIGINAL_EGA_PALETTE.map((register) => RGBI_RGB[rgbiOfEgaRegister(register)]),
  );
});

test('every RGBI colour is distinct so a game colour names its RGBI index', () => {
  assert.equal(new Set(RGBI_RGB).size, RGBI_RGB.length);
});
