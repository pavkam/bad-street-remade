import { TileGrid } from '../rendering/video-format.js';
import { hudLayout } from './hud-layout.js';

import type { TextPlace } from '../rendering/text-writer.js';
import type { HudShown } from './hud-shown.js';

/** A run of the panel's text: glyph tiles from a place, in one ink (a `hudInk` value). */
export interface HudLine {
  readonly tiles: readonly number[];
  readonly place: TextPlace;
  readonly ink: number;
}

/** The place of a glyph cell given by its index in the tile plane. */
function placeOf(cell: number): TextPlace {
  return { column: cell % TileGrid.Columns, row: Math.floor(cell / TileGrid.Columns) };
}

/**
 * What the status panel shows, as lines of text: a pure function of the record. Painting these
 * (with the text writer) is all the panel's picture is; the cells of the tile planes it still
 * writes are not read for it.
 */
export function hudLines(shown: HudShown): readonly HudLine[] {
  return [
    {
      tiles: shown.clockPictureTiles(),
      place: placeOf(hudLayout.timer.at),
      ink: shown.clockPictureInk(),
    },
  ];
}
