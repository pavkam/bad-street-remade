// The recordings held in the planes what every scene load left: the tile row below the status panel
// as glyph 255 in ink 6 (the edge mask), and ink 7 from cell 184 on (the street's tiles). The game
// draws that row as plain background and the street as its picture, and keeps no such cells (rule
// edge-mask-row-is-plain, src/game/rendering/scene/edge-mask.ts). Importing this adapter makes every
// scene load write them into the planes again, as it once did.
import './tile-planes.mjs';
import { SceneSetup } from '../../../dist/game/rendering/scene/setup.js';
import { GameHud } from '../../../dist/game/session/hud.js';
import { hudCells } from './hud-cells.mjs';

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

// The blank over the second player's lives bar (a single-player game's start) is longer than the rest
// of its row: it wrote over the first cells of this row too.
const BLANK_FIRST_CELL = 110;
const BLANK_CELLS = 17;
const showNewGame = GameHud.prototype.showNewGame;

GameHud.prototype.showNewGame = function showNewGameWithSpill() {
  showNewGame.call(this);

  const { session, renderer } = this.game;

  if (session.mode.kind !== 'attract' && !session.isTwoPlayerGame) {
    const shown = hudCells(renderer.hudShown).glyphs;

    for (let cell = EDGE_ROW.first; cell < BLANK_FIRST_CELL + BLANK_CELLS; cell++) {
      renderer.primaryTiles[cell] = shown[cell];
    }
  }
};
