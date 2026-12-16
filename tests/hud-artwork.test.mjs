import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import test from 'node:test';
import { BUNDLED_ARTWORK } from '../dist/resources.js';
import { hudPictureKey, hudPictureNames } from '../dist/game/rendering/scene/hud-paint.js';
import { decodeIndexedPng } from '../tools/build/indexed-png.mjs';

test('the status panel brings one picture for each piece of its bars, as its files hold them', () => {
  const files = readdirSync('assets/graphics/hud').sort();

  assert.deepEqual(files, hudPictureNames.map((name) => `${name}.png`).sort());
  assert.deepEqual([...BUNDLED_ARTWORK.hud.keys()].sort(), [...hudPictureNames].sort());

  for (const name of hudPictureNames) {
    const file = decodeIndexedPng(readFileSync(`assets/graphics/hud/${name}.png`), name);

    assert.deepEqual(
      BUNDLED_ARTWORK.hud.get(name),
      { width: file.width, height: file.height, pixels: file.pixels },
      name,
    );
  }

  assert.equal(hudPictureKey('life'), 'hud/life');
});
