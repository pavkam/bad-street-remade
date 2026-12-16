// The recordings held in the planes what every scene load left: the tile row below the status panel
// as glyph 255 in ink 6 (the edge mask), and ink 7 from cell 184 on (the street's tiles). The game
// draws that row as plain background and the street as its picture, and keeps no such cells (rule
// edge-mask-row-is-plain, src/game/rendering/scene/edge-mask.ts). Importing this adapter makes every
// scene load write them into the planes again, as it once did.
import './tile-planes.mjs';
import { SceneSetup } from '../../../dist/game/rendering/scene/setup.js';
import { HudView } from '../../../dist/game/ui/hud-view.js';
import { hudCells } from '../../../dist/game/ui/hud-picture.js';
import { hudLayout } from '../../../dist/game/ui/hud-layout.js';

const GLYPH = 255;
const INK = 6;
const STREET_INK = 7;
const STREET_FIRST_CELL = 184;

/** The cells of the row in the planes. */
export const EDGE_ROW = { first: 120, cells: 40 };

const load = SceneSetup.prototype.loadSceneResourceAndResetViewport;

SceneSetup.prototype.loadSceneResourceAndResetViewport = function loadWithEdgeRow(color) {
  load.call(this, color);

  const { primaryTiles, overlayTiles } = this.game.renderer;

  primaryTiles.fill(GLYPH, EDGE_ROW.first, EDGE_ROW.first + EDGE_ROW.cells);
  overlayTiles.fill(INK, EDGE_ROW.first, EDGE_ROW.first + EDGE_ROW.cells);
  overlayTiles.fill(STREET_INK, STREET_FIRST_CELL);
};

// A line of the panel's text that runs past the panel (the blank over the second player's lives bar is
// longer than the rest of its row) wrote over the first cells of this row too, asking for their repaint.
const changeText = HudView.prototype.changeText;

HudView.prototype.changeText = function changeTextWithSpill(lines, origin, change) {
  changeText.call(this, lines, origin, change);

  const { primaryTiles } = this.game.renderer;
  const shown = hudCells(this.game.renderer.hudShown).glyphs;

  for (const line of lines) {
    for (let index = 0; index < line.glyphs.length; index++) {
      const cell = origin + line.row * 40 + line.column + index;

      if (
        cell >= hudLayout.panelCells &&
        cell < hudLayout.panelCells + EDGE_ROW.cells &&
        primaryTiles[cell] !== shown[cell]
      ) {
        primaryTiles[cell] = shown[cell];
        this.game.invalidateTiles({
          left: (cell % 40) * 4,
          right: (cell % 40) * 4 + 4,
          top: Math.floor(cell / 40) * 8,
          bottom: Math.floor(cell / 40) * 8 + 8,
        });
      }
    }
  }
};
