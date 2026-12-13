import assert from 'node:assert/strict';
import { test } from 'node:test';
import { GameComponents } from '../dist/game/components.js';
import { loadRuntimeArtwork } from './artwork.mjs';

const artwork = loadRuntimeArtwork();

test('renderer owns tile planes and image references; scene setup owns opening layers', () => {
  const first = new GameComponents();
  const second = new GameComponents();

  first.renderer.tileImages = artwork.tiles;
  first.scenes.initializeTitleArtwork(artwork.introTiles);
  assert.equal('resources' in first, false);
  assert.equal(first.renderer.tileImages, artwork.tiles);
  assert.deepEqual(first.scenes.introPatterns, artwork.introTiles.subarray(0, 8000));
  assert.deepEqual(first.scenes.introCells, artwork.introTiles.subarray(8000, 9000));
  assert.deepEqual(first.scenes.introColors, artwork.introTiles.subarray(9000, 10000));
  assert.equal(first.scenes.introBackground, artwork.introTiles[10000]);
  first.renderer.primaryTiles[0] = 5;
  first.renderer.overlayTiles[0] = 7;
  first.scenes.introPatterns[0] ^= 1;
  assert.equal(second.renderer.primaryTiles[0], 0);
  assert.equal(second.renderer.overlayTiles[0], 0);
  assert.equal(second.scenes.introPatterns[0], 0);
  assert.equal(artwork.introTiles[0] ^ first.scenes.introPatterns[0], 1);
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
