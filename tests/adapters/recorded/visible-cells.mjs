// The recordings kept a glyph plane and an ink plane for the status panel. What a cell shows is its
// glyph and, for a glyph that is not blank, its ink: the ink under a blank glyph is invisible and nothing
// reads it. This is that picture of the planes, as one number per cell, from the planes or from the
// panel's values (HudShown), whichever the game holds.
import './tile-planes.mjs';
import * as picture from '../../../dist/game/ui/hud-picture.js';
import { hudLayout } from '../../../dist/game/ui/hud-layout.js';

const BLANK_GLYPH = 0;
const INK_RADIX = 256;

/** The cells as glyph * 256 + ink, 0 for a blank glyph. */
export function visibleCells(renderer) {
  const glyphs = Array.from(renderer.primaryTiles);
  const inks = Array.from(renderer.overlayTiles);

  if (picture.hudCells !== undefined) {
    const cells = picture.hudCells(renderer.hudShown);

    for (const [cell, glyph] of cells.glyphs.entries()) {
      // Below the panel only what stands on the unassigned indicator is a value; the rest is the street's.
      if (cell < hudLayout.panelCells || glyph !== BLANK_GLYPH) {
        glyphs[cell] = glyph;
        inks[cell] = cells.inks[cell] ?? 0;
      }
    }
  }

  return glyphs.map((glyph, cell) =>
    glyph === BLANK_GLYPH ? 0 : glyph * INK_RADIX + (inks[cell] ?? 0),
  );
}
