import type { TileRectangle } from '../rendering/scene/repaint-box.js';
import { PlayerOrdinal } from '../session/player-ordinal.js';
import { TileGrid } from '../rendering/video-format.js';
import { fontTiles } from './font.js';

/** The index of the glyph cell at `column` and `row` (counted from the picture's upper left, row by row). */
function cell(column: number, row: number): number {
  return row * TileGrid.Columns + column;
}

/** The picture area covered by `columns` by `rows` glyph cells from `column`, `row`. */
function glyphArea(column: number, row: number, columns: number, rows = 1): TileRectangle {
  return {
    left: column * TileGrid.SceneTileWidth,
    right: (column + columns) * TileGrid.SceneTileWidth,
    top: row * TileGrid.TileHeight,
    bottom: (row + rows) * TileGrid.TileHeight,
  };
}

// The status panel has three rows: the timer and its labels in the middle of the screen, a player's
// panel at each side. Rows: 0 is the turn marker and the clock, 1 the score and the stamina bars,
// 2 the lives.
export const PANEL_ROWS = 3;
const TURN_ROW = 0;
const SCORE_ROW = 1;
const LIVES_ROW = 2;

/** The stage counter shows this many digits, so the count wraps back to zero after 99. */
export const STAGE_NUMBER_CELLS = 2;

/** A player's panel is this many cells wide; the first player's is at the left edge, the second's at the right. */
const PLAYER_PANEL_WIDTH = 11;
/** Where, within a player's panel, each readout starts. */
const PANEL_OFFSETS = { turn: 3, score: 1, stageOnes: 9, livesRight: 7 } as const;

/** The cells of one player's panel, given the column it starts at. */
function playerPanelAt(firstColumn: number): {
  turn: number;
  score: number;
  stageOnes: number;
  livesRight: number;
} {
  return {
    turn: cell(firstColumn + PANEL_OFFSETS.turn, TURN_ROW),
    score: cell(firstColumn + PANEL_OFFSETS.score, SCORE_ROW),
    stageOnes: cell(firstColumn + PANEL_OFFSETS.stageOnes, SCORE_ROW),
    livesRight: cell(firstColumn + PANEL_OFFSETS.livesRight, LIVES_ROW),
  };
}

const playerOneFirstColumn = 0;
const playerTwoFirstColumn = TileGrid.Columns - PLAYER_PANEL_WIDTH;
const playerOne = playerPanelAt(playerOneFirstColumn);
const playerTwo = playerPanelAt(playerTwoFirstColumn);

/** The two player panels by name: the first player's at the left edge, the second's at the right. */
export type PanelName = 'first' | 'second';
export const PANELS: Readonly<Record<PanelName, typeof playerOne>> = {
  first: playerOne,
  second: playerTwo,
};
export const PANEL_NAMES: readonly PanelName[] = ['first', 'second'];

/** The leader's initials stand on the second panel's turn cells: whichever is drawn last shows. */
export const LEADER_INITIALS_CELL = playerTwo.turn;

/** The name of the panel of the player whose turn it is; none before a game starts. */
export function panelNameOf(ordinal: PlayerOrdinal): PanelName | undefined {
  if (ordinal === PlayerOrdinal.First) {
    return 'first';
  }

  return ordinal === PlayerOrdinal.Second ? 'second' : undefined;
}

/** The panel of the player whose turn it is; none before a game starts. */
export function playerPanel(ordinal: PlayerOrdinal): typeof playerOne | undefined {
  if (ordinal === PlayerOrdinal.First) {
    return playerOne;
  }

  if (ordinal === PlayerOrdinal.Second) {
    return playerTwo;
  }

  return undefined;
}

/** The clock and the stamina bars share a column, centred on the screen (a half cell rounds right). */
const CLOCK_DIGITS = 3;
const GAUGE_COLUMN = Math.ceil((TileGrid.Columns - CLOCK_DIGITS) / 2);

/** The labels of the gauges end one cell before them. */
function labelBeforeGauge(text: string, row: number): { at: number; glyphs: number[] } {
  const glyphs = fontTiles(text);

  return { at: cell(GAUGE_COLUMN - 1 - glyphs.length, row), glyphs };
}

const STAMINA_SEGMENTS = 10;
const CLOCK_ROW = 0;
const PLAYER_STAMINA_ROW = 1;
const OPPONENT_STAMINA_ROW = 2;
/** Where, within a player's panel, the cells a lives bar can cover start (up to the panel's lives column). */
const LIVES_BAR_START = { first: 2, second: 3 } as const;

/** The cells of one player's lives row that a lives change repaints. */
function livesBarArea(firstColumn: number, start: number): TileRectangle {
  return glyphArea(firstColumn + start, LIVES_ROW, PANEL_OFFSETS.livesRight - start + 1);
}

/** Where the turn marker waits, in glyph cells: by column and row, on the fifth row. */
export const UNASSIGNED_INDICATOR = { column: 35, row: 4 } as const;
/** Where the stage-complete screen's time bonus line takes the clock's digits, in glyph cells. */
const TIME_BONUS_DIGITS = { column: 25, row: 12 } as const;

// Positions are glyph cells; the rules above place everything the two panels and the gauges share.
export const hudLayout = {
  playerOne,
  playerTwo,
  // Exception: the turn marker waits here, on the fifth row, before a player takes control.
  unassignedIndicator: cell(UNASSIGNED_INDICATOR.column, UNASSIGNED_INDICATOR.row),
  panel: glyphArea(0, 0, TileGrid.Columns, PANEL_ROWS),
  panelCells: PANEL_ROWS * TileGrid.Columns,
  labels: [labelBeforeGauge('TIME', CLOCK_ROW), labelBeforeGauge('PLAYER', SCORE_ROW)],
  timer: {
    at: cell(GAUGE_COLUMN, CLOCK_ROW),
    digits: CLOCK_DIGITS,
    dirty: glyphArea(GAUGE_COLUMN, CLOCK_ROW, CLOCK_DIGITS),
  },
  stamina: {
    player: cell(GAUGE_COLUMN, PLAYER_STAMINA_ROW),
    opponent: cell(GAUGE_COLUMN, OPPONENT_STAMINA_ROW),
    segments: STAMINA_SEGMENTS,
  },
  opponentLabel: labelBeforeGauge('ENEMY', OPPONENT_STAMINA_ROW).at,
  // Exception: the stage-complete screen copies the clock's three digits to this spot of the time bonus line.
  timeBonusDigits: {
    at: cell(TIME_BONUS_DIGITS.column, TIME_BONUS_DIGITS.row),
    dirty: glyphArea(TIME_BONUS_DIGITS.column, TIME_BONUS_DIGITS.row, CLOCK_DIGITS),
  },
  // A single-player game blanks the second player's score row where it would be.
  singlePlayerBlank: cell(playerTwoFirstColumn + PANEL_OFFSETS.score, LIVES_ROW),
  // A lives change repaints the cells a lives bar can cover on both sides, including in
  // single-player games. The second player's bar starts one cell further in than the first's.
  livesRedraw: [
    livesBarArea(playerOneFirstColumn, LIVES_BAR_START.first),
    livesBarArea(playerTwoFirstColumn, LIVES_BAR_START.second),
  ],
} as const;

export const hudInk = { blank: 1, text: 7, depleted: 10, filled: 13 } as const;
