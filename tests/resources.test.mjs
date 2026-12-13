import assert from 'node:assert/strict';
import { test } from 'node:test';
import { GameComponents } from '../dist/game/components.js';
import { loadRuntimeArtwork } from './artwork.mjs';

const artwork = loadRuntimeArtwork();

test('renderer owns its tile planes and shares read-only bitmap assets', () => {
  const first = new GameComponents();
  const second = new GameComponents();

  first.renderer.tileImages = artwork.tiles;
  assert.equal('resources' in first, false);
  assert.equal(first.renderer.tileImages, artwork.tiles);
  first.renderer.primaryTiles[0] = 5;
  first.renderer.overlayTiles[0] = 7;
  assert.equal(second.renderer.primaryTiles[0], 0);
  assert.equal(second.renderer.overlayTiles[0], 0);
});

test('glyph 255 retains the live renderer edge-mask rows', () => {
  const game = new GameComponents();

  game.renderer.tileImages = artwork.tiles;

  for (let row = 0; row < 8; row++) {
    const value = 0xa5 ^ row;

    game.renderer.primaryTiles[1016 + row] = value;
    assert.equal(game.renderer.readTilePattern(255 * 8 + row, 'glyphs'), value);
  }
});
