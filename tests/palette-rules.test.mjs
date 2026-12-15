import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import test from 'node:test';
import {
  CGA_SPRITE_DITHER,
  EGA_SPRITE_INKS,
} from '../dist/game/rendering/raster/sprite-colours.js';
import { CGA_TILE_DITHER } from '../dist/game/rendering/raster/cga.js';

// The palette rules are written as named colours and dither builders next to the code that draws
// with them. These digests were taken of the three plain tables they replaced (src/data/palettes.ts)
// so the rules must expand to exactly the same values, in the same order.
const digest = (value) => createHash('sha256').update(JSON.stringify(value)).digest('hex');

test('the EGA sprite inks are unchanged', () => {
  assert.equal(
    digest(EGA_SPRITE_INKS),
    '339ac4dcccbe803c2fe2775ced12e271b83635e9354da0e4573a74d272fef025',
  );
});

test('the CGA sprite dithers are unchanged', () => {
  assert.equal(
    digest(CGA_SPRITE_DITHER),
    'e6420032f01815b95c7ebeae66a6e9bb57f17f48fb0c55465cd91ea415a69944',
  );
});

test('the CGA tile dithers are unchanged', () => {
  assert.equal(
    digest(CGA_TILE_DITHER),
    'd60b9f00aecdddd82955701568adbfefea1d56fecaae18ae950fbec25f1a1c64',
  );
});
