// Where the status panel's parts sit: three rows of text cells across the top of the screen, a
// player's panel at each side and the clock and the stamina gauges in one column in the middle.
import { GLYPH_SIZE, TEXT_GRID } from '../rendering/drawing.js';
import type { TextPlace } from '../rendering/font.js';

// Rows: 0 is the turn marker and the clock, 1 the score and the stamina bars, 2 the lives.
export const PANEL_ROWS = 3;
/** Below them is one empty row; the street begins under it, this many picture lines from the top. */
export const PANEL_HEIGHT = (PANEL_ROWS + 1) * GLYPH_SIZE;
export const TURN_ROW = 0;
export const SCORE_ROW = 1;
export const LIVES_ROW = 2;

/** The clock and the stamina bars share a column, centred on the screen (a half cell rounds right). */
export const CLOCK_DIGITS = 3;
export const GAUGE_COLUMN = Math.ceil((TEXT_GRID.columns - CLOCK_DIGITS) / 2);

/** A word that labels a gauge: it ends one cell before the gauge's column. */
export interface PanelLabel {
  readonly at: TextPlace;
  readonly text: string;
}

export function labelBeforeGauge(text: string, row: number): PanelLabel {
  return { at: { column: GAUGE_COLUMN - 1 - text.length, row }, text };
}
