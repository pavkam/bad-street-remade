import { hudLayout } from '../../ui/hud-layout.js';
import { screenText } from '../../ui/screen-text.js';
import { TileGrid } from '../video-format.js';

/**
 * Rule picture-holds-cells. The original repainted only the rectangles that were asked for, so a
 * cell whose plane changed without a repaint that covered it kept its old picture. Comparing every
 * presented picture of every recorded tape with the planes finds three groups of cells where that
 * shows, and no others:
 *
 * - the clock's digits: the stage start writes them while the street scrolls, and a scrolling frame
 *   repaints only the column it reveals;
 * - the stage start message ("STAGE 1"), for the same reason;
 * - the opponent stamina gauge: its frame is written to the plane in the filled ink without a
 *   repaint, so a segment that becomes filled keeps its old picture until a repaint covers it.
 *
 * The renderer keeps what these cells show (see `SceneRenderer.heldCells`) and refreshes it from the
 * planes for the cells inside the union of the rectangles invalidated since the last frame.
 */
export const HELD_CELL_RANGES: readonly { name: string; first: number; count: number }[] = [
  { name: 'clock digits', first: hudLayout.timer.at, count: hudLayout.timer.digits },
  {
    name: 'stage start message',
    first: stageStartLine().row * TileGrid.Columns + stageStartLine().column,
    count: stageStartLine().glyphs.length,
  },
  {
    name: 'opponent stamina gauge',
    first: hudLayout.stamina.opponent,
    count: hudLayout.stamina.segments,
  },
];

/** The first line the stage start writes (its row and column hold the first held cells). */
function stageStartLine(): (typeof screenText.stageStart)[number] {
  const [firstLine] = screenText.stageStart;

  return firstLine;
}

/** The cells of every range, in order. */
export function heldCellList(): number[] {
  return HELD_CELL_RANGES.flatMap(({ first, count }) =>
    Array.from({ length: count }, (_, index) => first + index),
  );
}
