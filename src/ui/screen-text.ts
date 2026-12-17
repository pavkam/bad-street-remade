import { numberText } from './font.js';
import { STAGE_NUMBER_CELLS, TEXT_GRID } from './hud-layout.js';

/** One run of text on the screen; `column` and `row` count glyph cells from the upper left. */
export interface ScreenLine {
  readonly column: number;
  readonly row: number;
  readonly text: string;
  /** The colour it is drawn in, where it is not the screen's usual one. */
  readonly colour?: number;
}

/** The only place that spells a position as a column and a row; every screen below states a rule or a named exception. */
export function line(column: number, row: number, text: string, colour?: number): ScreenLine {
  return colour === undefined ? { column, row, text } : { column, row, text, colour };
}

/** The column that centres `cells` glyphs, rounding a half cell to the right. */
export function centred(cells: number): number {
  return Math.ceil((TEXT_GRID.columns - cells) / 2);
}

/** Where the stage banners start, in glyph cells (authored by column, not centred). */
const STAGE_BANNER = {
  complete: { column: 12, row: 10 },
  timeBonus: { column: 9, row: 12 },
  start: { column: 15, row: 10 },
} as const;

/** Exceptions: the stage banners were authored by column, not centred. */
export const stageComplete = [
  line(STAGE_BANNER.complete.column, STAGE_BANNER.complete.row, 'STAGE COMPLETE'),
];

/** The time bonus line: the bonus per second and the seconds left (the clock's digits as text). */
export function timeBonus(clock: string): ScreenLine[] {
  return [
    line(STAGE_BANNER.timeBonus.column, STAGE_BANNER.timeBonus.row, `TIME BONUS 10 × ${clock}`),
  ];
}

/** The banner that opens a stage; its number is two cells, a zero tens digit blank. */
export function stageStart(stage: number): ScreenLine[] {
  return [
    line(
      STAGE_BANNER.start.column,
      STAGE_BANNER.start.row,
      `STAGE ${numberText(stage, STAGE_NUMBER_CELLS)}`,
    ),
  ];
}
