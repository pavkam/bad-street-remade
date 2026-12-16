import assert from 'node:assert/strict';
import { test } from 'node:test';
import { GameComponents } from '../dist/game/components.js';
import { loadRuntimeArtwork } from './adapters/artwork.mjs';

const artwork = loadRuntimeArtwork();

test('the renderer shares read-only bitmap assets', () => {
  const first = new GameComponents();

  first.renderer.glyphs = artwork.glyphs;
  assert.equal('resources' in first, false);
  assert.equal(first.renderer.glyphs, artwork.glyphs);
});
