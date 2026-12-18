import assert from 'node:assert/strict';
import test from 'node:test';
import { FONT_CHARACTERS, fontTiles, isTypedNameCharacter } from '../dist/artwork/font-tiles.js';
import { GameFont } from '../dist/artwork/game-font.js';
import { loadRuntimeArtwork } from './adapters/artwork.mjs';

test('the screen font covers the menu, scores and name entry on a fixed grid', () => {
  const { glyphs } = loadRuntimeArtwork();
  const font = new GameFont(glyphs);

  assert.equal(glyphs.length, FONT_CHARACTERS.length);

  for (const character of new Set(FONT_CHARACTERS)) {
    const [glyph] = font.glyphsOf(character);

    assert.deepEqual([glyph.width, glyph.height], [8, 8]);
    assert.equal(glyph.pixels.some(Boolean), character !== ' ', character);
  }

  assert.equal(font.glyphsOf('COPYRIGHT ©1987 BEAM SOFTWARE').length, 30);
  assert.deepEqual(fontTiles(' 09×?_AZ©»'), [0, 1, 10, 15, 16, 17, 18, 43, 44, 45, 46]);
  assert.throws(() => font.glyphsOf(':'), /no glyph/);
});

test('a high-score name takes digits and capitals only', () => {
  for (const character of ['0', '9', 'A', 'Z']) {
    assert.ok(isTypedNameCharacter(character), character);
  }

  for (const character of [':', ';', '<', '=', '>', '?', '@', 'a', ' ', 'AB']) {
    assert.ok(!isTypedNameCharacter(character), character);
  }
});
