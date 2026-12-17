import assert from 'node:assert/strict';
import test from 'node:test';
import * as font from '../dist/artwork/font-tiles.js';
import { loadRuntimeArtwork } from './adapters/artwork.mjs';
import { fontSheetTiles } from '../tools/build/shipped-artwork.mjs';
import { FONT_GLYPH_COUNT, GlyphTile, isTypedNameCharacter } from '../dist/artwork/font-tiles.js';

const FONT_SHEET_TILES = fontSheetTiles(font);

test('the font sheet packs the drawn glyphs in tile order, with no cell for blank or codes 11 to 14', () => {
  assert.equal(FONT_SHEET_TILES.length, 42);
  assert.deepEqual(
    FONT_SHEET_TILES,
    [...FONT_SHEET_TILES].sort((a, b) => a - b),
  );
  assert.ok(!FONT_SHEET_TILES.includes(GlyphTile.blank));

  for (const tile of [11, 12, 13, 14]) {
    assert.ok(!FONT_SHEET_TILES.includes(tile), `tile ${tile} draws nothing`);
  }

  const { glyphs } = loadRuntimeArtwork();

  assert.equal(glyphs.length, FONT_GLYPH_COUNT);
  assert.ok(glyphs[GlyphTile.blank].pixels.every((pixel) => pixel === 0));
  assert.ok(glyphs[GlyphTile.capitalA].pixels.some((pixel) => pixel !== 0));
  assert.ok(glyphs[GlyphTile.underscore].pixels.some((pixel) => pixel !== 0));
});

test('a high-score name takes digits and capitals only', () => {
  for (const character of ['0', '9', 'A', 'Z']) {
    assert.ok(isTypedNameCharacter(character), character);
  }

  for (const character of [':', ';', '<', '=', '>', '?', '@', 'a', ' ', 'AB']) {
    assert.ok(!isTypedNameCharacter(character), character);
  }
});
