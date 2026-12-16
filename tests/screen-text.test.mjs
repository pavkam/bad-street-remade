import './adapters/recorded/tile-planes.mjs';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { recordedScreens } from './adapters/recorded/screen-entries.mjs';
import { GameComponents } from '../dist/game/components.js';
import { drawScreenText } from './adapters/recorded/draw-screen-text.mjs';

// Recorded from the unmodified dos-verification-v1 TypeScript renderer. Include dirty
// rectangles in order, full glyph and color planes, and live fields outside normal play.
const reference = JSON.parse(readFileSync(new URL('./fixtures/screen-text.json', import.meta.url)));

// The fixture was recorded when live text fields held stored character codes (tile + 47), including
// codes no text can spell. The adapter (recorded/screen-entries.mjs) builds each entry from the game's
// lines and swaps each live cell for the one reading that stored code; tests/live-text.test.mjs pins
// what the game's text says for the values it shows.
for (const name of Object.keys(recordedScreens())) {
  test(`screen text preserves the original cells and redraw order for ${name}`, () => {
    const state = new GameComponents();
    const digest = createHash('sha256');

    for (const [index, marker] of [32, 47, 48, 49, 53, 57, 65, 83, 90, 255].entries()) {
      state.renderer.primaryTiles.fill(index);
      state.renderer.overlayTiles.fill(42);
      drawScreenText(state, recordedScreens(marker)[name], 0, undefined, (rect) =>
        digest.update(JSON.stringify(rect)),
      );
      digest.update(state.renderer.primaryTiles);
      digest.update(state.renderer.overlayTiles);
    }

    assert.equal(digest.digest('hex'), reference[name]);
  });
}
