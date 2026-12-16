import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import test from 'node:test';
import { EGA_SPRITE_INKS } from '../dist/game/rendering/raster/sprite-colours.js';

// The palette rules are written as named colours next to the code that draws with them. This digest
// was taken of the plain table they replaced (src/data/palettes.ts), so the rule must expand to
// exactly the same values, in the same order. (The CGA dither tables that were pinned beside it went
// with the CGA look, #1151.)
const digest = (value) => createHash('sha256').update(JSON.stringify(value)).digest('hex');

test('the EGA sprite inks are unchanged', () => {
  assert.equal(
    digest(EGA_SPRITE_INKS),
    '339ac4dcccbe803c2fe2775ced12e271b83635e9354da0e4573a74d272fef025',
  );
});
