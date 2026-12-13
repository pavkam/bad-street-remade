import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { screenText } from '../dist/data/screen-text.js';
import { GameComponents } from '../dist/game/components.js';
import { drawScreenText } from '../dist/game/rendering/tiles.js';

// Recorded from the unmodified dos-verification-v1 TypeScript renderer. Include dirty
// rectangles in order, full glyph and color planes, and live fields outside normal play.
const reference = JSON.parse(readFileSync(new URL('./fixtures/screen-text.json', import.meta.url)));
const hudOrigins = { blankPanel: 110, blankPlayerTurn: 32, playerTurn: 3 };
const colored = new Set(['opponentLabel', 'leader', 'playerTurn']);

for (const [name, layout] of Object.entries(screenText)) {
  test(`screen text preserves the original cells and redraw order for ${name}`, () => {
    const state = new GameComponents();
    const digest = createHash('sha256');

    for (const [index, marker] of [32, 47, 48, 49, 53, 57, 65, 83, 90, 255].entries()) {
      state.renderer.primaryTiles.fill(index);
      state.renderer.overlayTiles.fill(42);
      state.session.menuPlayerMarker = marker;
      state.session.menuStageCharacter = marker;
      state.session.menuDeviceMarker = marker;
      state.hud.playerTurnCharacter = marker;
      state.hud.stageLabelTens = marker;
      state.hud.stageLabelOnes = marker;
      state.hud.leaderName = [marker, 90, 47];
      drawScreenText(
        state,
        layout,
        (rect) => digest.update(JSON.stringify(rect)),
        hudOrigins[name] ?? 0,
        colored.has(name) ? 7 : undefined,
      );
      digest.update(state.renderer.primaryTiles);
      digest.update(state.renderer.overlayTiles);
    }

    assert.equal(digest.digest('hex'), reference[name]);
  });
}
