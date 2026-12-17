// The recordings place text in cells, 40 across and 25 down the screen; the game places it in percents of
// the screen. These take a place of the game to the cells it covers.
import { SCREEN_COLOURS } from '../../../dist/artwork/colours.js';
import { fontTiles } from '../../../dist/artwork/font-tiles.js';

/** A cell of the recorded screen, in percents of the screen. */
export const CELL = { width: 2.5, height: 4 };
export const CELLS_ACROSS = 100 / CELL.width;

/** Characters a recorded score has, blanks before it: the high-score table's ranks and points were drawn so. */
const SCORE_CELLS = 6;

/** The text of a line with the blanks the recordings have before a rank or a score. */
const padded = ({ align, text }) =>
  align === 'right' && /^\d+$/.test(text) ? text.padStart(SCORE_CELLS) : text;

/** The cell at a place given in percents. */
export const cellAt = (x, top) => ({ column: x / CELL.width, row: top / CELL.height });

/** A line of the game's text as the recordings hold it: the cell it begins at, its text and its colour. */
export function inCells({ x, top, text, align, colour = SCREEN_COLOURS.text }) {
  const recorded = padded({ align, text });
  const part = { centre: 0.5, right: 1 }[align] ?? 0;

  return {
    ...cellAt(x - fontTiles(recorded).length * CELL.width * part, top),
    text: recorded,
    colour,
  };
}

/**
 * Makes a game write the spaces the recordings had before a rank and a score. The shipped font's space is
 * blank, so nothing shows of them; the stand-in artwork's is not, so the pinned pictures hold them.
 */
export function withPaddedNumbers(game) {
  const show = game.screenText.show.bind(game.screenText);

  game.screenText.show = (lines) => show(lines.map((line) => ({ ...line, text: padded(line) })));

  return game;
}
