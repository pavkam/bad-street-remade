// The recordings place text in cells, 40 across and 25 down the screen; the game places it in percents of
// the screen. These take a place of the game to the cells it covers.
import { SCREEN_COLOURS } from '../../../dist/artwork/colours.js';
import { fontTiles } from '../../../dist/artwork/font-tiles.js';

/** A cell of the recorded screen, in percents of the screen. */
export const CELL = { width: 2.5, height: 4 };
export const CELLS_ACROSS = 100 / CELL.width;

/** Characters a recorded score has, blanks before it: the high-score table's ranks and points were drawn so. */
const SCORE_CELLS = 6;

/** The cell at a place given in percents. */
export const cellAt = (x, top) => ({ column: x / CELL.width, row: top / CELL.height });

/** A line of the game's text as the recordings hold it: the cell it begins at, its text and its colour. */
export function inCells({ x, top, text, align, colour = SCREEN_COLOURS.text }) {
  const recorded = align === 'right' && /^\d+$/.test(text) ? text.padStart(SCORE_CELLS) : text;
  const part = { centre: 0.5, right: 1 }[align] ?? 0;

  return {
    ...cellAt(x - fontTiles(recorded).length * CELL.width * part, top),
    text: recorded,
    colour,
  };
}
