// The composed pixels of the status panel's rows after every call of the HUD trace (hud-trace.mjs).
import { createHash } from 'node:crypto';
import './recorded/tile-planes.mjs';
import { traceHud } from './hud-trace.mjs';
import { EDGE_ROW } from './recorded/edge-mask-row.mjs';
import { PANEL_CELLS } from './recorded/hud-cells.mjs';
import { BUNDLED_ARTWORK } from '../../dist/resources.js';
import { composePicture } from '../../dist/game/rendering/scene/compose.js';
import { createVideoBuffers } from '../../dist/game/rendering/video-buffers.js';
import { PANEL_ROWS } from '../../dist/game/ui/hud-layout.js';
import { TileGrid } from '../../dist/game/rendering/video-format.js';
import { Screen } from '../../dist/game/rendering/screen.js';

/** The digest of the panel's rows of the composed picture after each call, by the call's label. */
const hudPictures = new Map(
  [...BUNDLED_ARTWORK.hud].map(([name, picture]) => [`hud/${name}`, picture]),
);

export function panelPictures() {
  const pictures = {};
  const buffers = createVideoBuffers();
  let renderer;

  traceHud((label, game) => {
    renderer = game.renderer;

    // The game builds the panel's template (its words, blank ink) before any of its calls draw.
    if (label === 'backdrop') {
      game.scenes.buildHudTileTemplate();
      // The recordings' scene load leaves the edge-mask row in the planes (see edge-mask-row.mjs); the game draws none.
      renderer.primaryTiles.fill(0, PANEL_CELLS, PANEL_CELLS + Screen.columns);
    }

    renderer.glyphs = BUNDLED_ARTWORK.glyphs;
    // The trace's adapter writes the old edge-mask row into the planes for its hashes; the game draws
    // that row as plain background and has no glyph for it.
    renderer.primaryTiles.fill(0, EDGE_ROW.first, EDGE_ROW.first + EDGE_ROW.cells);
    composePicture(renderer, hudPictures, buffers);

    const rows = buffers.video.subarray(0, PANEL_ROWS * TileGrid.TileHeight * Screen.width);

    pictures[label] = createHash('sha256').update(rows).digest('hex');
  });

  return pictures;
}
