// The recordings held the edge mask in the planes: the tile row below the status panel was glyph 255
// in ink 6 from every scene load on. The game draws that row as plain background and keeps no such
// cells (rule edge-mask-row-is-plain, src/game/rendering/scene/edge-mask.ts). Importing this adapter
// makes every scene load write the row into the planes again, as it once did.
import { SceneSetup } from '../../../dist/game/rendering/scene/setup.js';

const GLYPH = 255;
const INK = 6;
const FIRST_CELL = 120;
const CELLS = 40;

const load = SceneSetup.prototype.loadSceneResourceAndResetViewport;

SceneSetup.prototype.loadSceneResourceAndResetViewport = function loadWithEdgeRow(color) {
  load.call(this, color);

  const { primaryTiles, overlayTiles } = this.game.renderer;

  primaryTiles.fill(GLYPH, FIRST_CELL, FIRST_CELL + CELLS);
  overlayTiles.fill(INK, FIRST_CELL, FIRST_CELL + CELLS);
};
