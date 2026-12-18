import assert from 'node:assert/strict';
import { readdirSync } from 'node:fs';
import test from 'node:test';
import artwork from '../dist/page/compiled-artwork.js';
import { fileBitmap, hudPictures } from './adapters/artwork.mjs';

test('the HUD draws all its imported PNGs without a second copy in the artwork pack', () => {
  const pictures = hudPictures();
  const files = readdirSync('assets/graphics/hud').sort();

  assert.equal('hud' in artwork, false);
  assert.deepEqual(files, [...pictures.keys()].map((name) => `${name}.png`).sort());

  for (const [name, picture] of pictures) {
    assert.deepEqual(picture, { name, ...fileBitmap(`assets/graphics/hud/${name}.png`) }, name);
  }
});
