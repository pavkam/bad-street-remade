import { PlayerOrdinal } from '../session/player-ordinal.js';
import { TileGrid } from '../rendering/video-format.js';
import { fontTiles } from './font.js';

import type { TextPlace } from '../rendering/text-writer.js';
import type { TileRectangle } from '../rendering/scene/repaint-box.js';

/** The cell `count` cells to the right of `place` (to the left for a negative count). */
export function along(place: TextPlace, count: number): TextPlace {
  return { column: place.column + count, row: place.row };
}

/** The picture area covered by `columns` by `rows` glyph cells from `place`. */
export function glyphArea(place: TextPlace, columns: number, rows = 1): TileRectangle {
  return {
    left: place.column * TileGrid.SceneTileWidth,
    right: (place.column + columns) * TileGrid.SceneTileWidth,
    top: place.row * TileGrid.TileHeight,
    bottom: (place.row + rows) * TileGrid.TileHeight,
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

/** The places of one player's panel, given the column it starts at. */
function playerPanelAt(firstColumn: number): Record<keyof typeof PANEL_OFFSETS, TextPlace> {
  return {
    turn: { column: firstColumn + PANEL_OFFSETS.turn, row: TURN_ROW },
    score: { column: firstColumn + PANEL_OFFSETS.score, row: SCORE_ROW },
    stageOnes: { column: firstColumn + PANEL_OFFSETS.stageOnes, row: SCORE_ROW },
    livesRight: { column: firstColumn + PANEL_OFFSETS.livesRight, row: LIVES_ROW },
  };
}

/** The two player panels by name: the first player's at the left edge, the second's at the right. */
export type PanelName = 'first' | 'second';
export const PANELS: Readonly<Record<PanelName, ReturnType<typeof playerPanelAt>>> = {
  first: playerPanelAt(0),
  second: playerPanelAt(TileGrid.Columns - PLAYER_PANEL_WIDTH),
};
export const PANEL_NAMES: readonly PanelName[] = ['first', 'second'];

/** The name of the panel of the player whose turn it is; none before a game starts. */
export function panelNameOf(ordinal: PlayerOrdinal): PanelName | undefined {
  if (ordinal === PlayerOrdinal.First) {
    return 'first';
  }

  return ordinal === PlayerOrdinal.Second ? 'second' : undefined;
}

/** The clock and the stamina bars share a column, centred on the screen (a half cell rounds right). */
const CLOCK_DIGITS = 3;
const GAUGE_COLUMN = Math.ceil((TileGrid.Columns - CLOCK_DIGITS) / 2);

/** The labels of the gauges end one cell before them. */
function labelBeforeGauge(text: string, row: number): { at: TextPlace; glyphs: number[] } {
  const glyphs = fontTiles(text);

  return { at: { column: GAUGE_COLUMN - 1 - glyphs.length, row }, glyphs };
}

const STAMINA_SEGMENTS = 10;
const CLOCK_ROW = 0;
const PLAYER_STAMINA_ROW = 1;
const OPPONENT_STAMINA_ROW = 2;

/** Where the turn marker waits, in glyph cells: by column and row, on the fifth row. */
export const UNASSIGNED_INDICATOR: TextPlace = { column: 35, row: 4 };
/** Where the stage-complete screen's time bonus line takes the clock's digits, in glyph cells. */
const TIME_BONUS_DIGITS: TextPlace = { column: 25, row: 12 };

// Positions are glyph cells; the rules above place everything the two panels and the gauges share.
export const hudLayout = {
  // Exception: the turn marker waits here, on the fifth row, before a player takes control.
  unassignedIndicator: UNASSIGNED_INDICATOR,
  panel: glyphArea({ column: 0, row: 0 }, TileGrid.Columns, PANEL_ROWS),
  labels: [labelBeforeGauge('TIME', CLOCK_ROW), labelBeforeGauge('PLAYER', SCORE_ROW)],
  timer: {
    at: { column: GAUGE_COLUMN, row: CLOCK_ROW },
    digits: CLOCK_DIGITS,
    dirty: glyphArea({ column: GAUGE_COLUMN, row: CLOCK_ROW }, CLOCK_DIGITS),
  },
  stamina: {
    player: { column: GAUGE_COLUMN, row: PLAYER_STAMINA_ROW },
    opponent: { column: GAUGE_COLUMN, row: OPPONENT_STAMINA_ROW },
    segments: STAMINA_SEGMENTS,
  },
  opponentLabel: labelBeforeGauge('ENEMY', OPPONENT_STAMINA_ROW).at,
  // Exception: the stage-complete screen copies the clock's three digits to this spot of the time bonus line.
  timeBonusDigits: {
    at: TIME_BONUS_DIGITS,
    dirty: glyphArea(TIME_BONUS_DIGITS, CLOCK_DIGITS),
  },
} as const;

export const hudInk = { blank: 1, text: 7 } as const;
