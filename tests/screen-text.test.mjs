import './adapters/recorded/tile-planes.mjs';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { screenText } from '../dist/game/ui/screen-text.js';
import { GameComponents } from '../dist/game/components.js';
import { watchInvalidations } from './adapters/invalidations.mjs';
import { drawScreenText } from './adapters/recorded/draw-screen-text.mjs';

// Recorded from the unmodified dos-verification-v1 TypeScript renderer. Include dirty
// rectangles in order, full glyph and color planes, and live fields outside normal play.
const reference = JSON.parse(readFileSync(new URL('./fixtures/screen-text.json', import.meta.url)));

// The fixture was recorded when live text fields held stored character codes (tile + 47), including
// codes no text can spell. The adapter swaps each live glyph for one reading that stored code;
// tests/live-text.test.mjs pins how the domain values reach the same tiles.
function withStoredCharacters(name, layout, marker) {
  const storedCodes = { leader: [marker, 90, 47] };

  return layout.map((line) => {
    let live = 0;

    return {
      ...line,
      glyphs: line.glyphs.map((glyph) =>
        typeof glyph === 'function' ? storedGlyph(storedCodes[name]?.[live++] ?? marker) : glyph,
      ),
    };
  });
}

const storedGlyph = (code) => () => code - 47;
const hudOrigins = { blankPanel: 110, blankPlayerTurn: 32, playerTurn: 3 };
const colored = new Set(['opponentLabel', 'leader', 'playerTurn']);

for (const [name, layout] of Object.entries(screenText)) {
  test(`screen text preserves the original cells and redraw order for ${name}`, () => {
    const state = new GameComponents();
    const digest = createHash('sha256');

    watchInvalidations(state, (rect) => digest.update(JSON.stringify(rect)));

    for (const [index, marker] of [32, 47, 48, 49, 53, 57, 65, 83, 90, 255].entries()) {
      state.renderer.primaryTiles.fill(index);
      state.renderer.overlayTiles.fill(42);
      drawScreenText(
        state,
        withStoredCharacters(name, layout, marker),
        hudOrigins[name] ?? 0,
        colored.has(name) ? 7 : undefined,
      );
      digest.update(state.renderer.primaryTiles);
      digest.update(state.renderer.overlayTiles);
    }

    assert.equal(digest.digest('hex'), reference[name]);
  });
}
