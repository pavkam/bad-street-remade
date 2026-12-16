// The recordings held the status panel's glyphs as cells of the tile plane; the game keeps what the panel
// shows as values (HudShown). The plane the recordings saw is the plane with the cells of the values
// written in. (The ink plane of the recordings also held ink under blank glyphs, which nothing reads.)
import './tile-planes.mjs';
import { hudCells } from '../../../dist/game/ui/hud-picture.js';
import { hudLayout } from '../../../dist/game/ui/hud-layout.js';

/** The renderer's primary plane (or the one given, such as the plane with the text) with the glyph cells of the panel's values written in. */
export function planeWithHud(renderer, plane = Array.from(renderer.primaryTiles)) {
  for (const [cell, glyph] of hudCells(renderer.hudShown).glyphs.entries()) {
    // Below the panel only what stands on the unassigned indicator is a value; the rest is the street's.
    if (cell < hudLayout.panelCells || glyph !== 0) {
      plane[cell] = glyph;
    }
  }

  return plane;
}
