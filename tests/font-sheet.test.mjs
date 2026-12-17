import assert from 'node:assert/strict';
import test from 'node:test';
import * as font from '../dist/rendering/font.js';
import { loadRuntimeArtwork } from './adapters/artwork.mjs';
import { fontSheetTiles } from '../tools/build/shipped-artwork.mjs';
import { FONT_GLYPH_COUNT, GlyphTile, RULE_GLYPH_ROWS } from '../dist/rendering/font.js';

const FONT_SHEET_TILES = fontSheetTiles(font);

test('the font sheet packs the drawn glyphs, with no cell for blank or the rule-drawn marks', () => {
  assert.equal(FONT_SHEET_TILES.length, 41);
  assert.deepEqual(
    FONT_SHEET_TILES,
    [...FONT_SHEET_TILES].sort((a, b) => a - b),
  );
  assert.ok(!FONT_SHEET_TILES.includes(GlyphTile.blank));

  for (const tile of RULE_GLYPH_ROWS.keys()) {
    assert.ok(!FONT_SHEET_TILES.includes(tile), `tile ${tile} is drawn by rule`);
  }

  const { glyphs } = loadRuntimeArtwork();

  assert.equal(glyphs.length, FONT_GLYPH_COUNT);
  assert.ok(glyphs[GlyphTile.blank].pixels.every((pixel) => pixel === 0));
  assert.ok(glyphs[GlyphTile.capitalA].pixels.some((pixel) => pixel !== 0));
});
