import assert from 'node:assert/strict';
import test from 'node:test';
import { CGA_RGB, EGA_RGB } from '../dist/game/rendering/video-format.js';
import { ORIGINAL_EGA_PALETTE, rgbiOfEgaRegister } from './adapters/ega-registers.mjs';

test('the EGA colours are the RGBI colours of the original palette registers', () => {
  assert.deepEqual(
    EGA_RGB,
    ORIGINAL_EGA_PALETTE.map((register) => CGA_RGB[rgbiOfEgaRegister(register)]),
  );
});

test('every RGBI colour is distinct so an EGA colour names its RGBI index', () => {
  assert.equal(new Set(CGA_RGB).size, CGA_RGB.length);
});
