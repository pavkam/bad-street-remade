import type { TileRectangle } from '../game/rendering/tiles.js';
import { TileGrid } from '../game/rendering/video-format.js';
import { fontGlyphs } from './screen-text.js';

function cell(column: number, row: number): number {
  return row * TileGrid.Columns + column;
}

function glyphArea(column: number, row: number, columns: number, rows = 1): TileRectangle {
  return {
    left: column * TileGrid.SceneTileWidth,
    right: (column + columns) * TileGrid.SceneTileWidth,
    top: row * TileGrid.TileHeight,
    bottom: (row + rows) * TileGrid.TileHeight,
  };
}

const playerOne = {
  turn: cell(3, 0),
  score: cell(1, 1),
  stageOnes: cell(9, 1),
  livesRight: cell(7, 2),
};
const playerTwo = {
  turn: cell(32, 0),
  score: cell(30, 1),
  stageOnes: cell(38, 1),
  livesRight: cell(36, 2),
};

export function playerPanel(ordinal: number): typeof playerOne | undefined {
  if (ordinal === 1) {
    return playerOne;
  }

  if (ordinal === 2) {
    return playerTwo;
  }

  return undefined;
}

// Coordinates are glyph columns and rows, starting at the upper left of the picture.
export const hudLayout = {
  playerOne,
  playerTwo,
  // Original turn/stage destination before the first player takes control.
  unassignedIndicator: cell(35, 4),
  panel: glyphArea(0, 0, TileGrid.Columns, 3),
  panelCells: 3 * TileGrid.Columns,
  labels: [
    { at: cell(14, 0), glyphs: fontGlyphs('TIME') },
    { at: cell(12, 1), glyphs: fontGlyphs('PLAYER') },
  ],
  timer: {
    at: cell(19, 0),
    digits: 3,
    resetColorCells: 8,
    updatesBetweenFlashes: 3,
    dirty: glyphArea(19, 0, 3),
  },
  stamina: { player: cell(19, 1), opponent: cell(19, 2), segments: 10 },
  opponentLabel: cell(13, 2),
  singlePlayerBlank: cell(30, 2),
  // A lives change repaints these spans on both sides, including in single-player games.
  livesRedraw: [glyphArea(2, 2, 6), glyphArea(32, 2, 5)],
} as const;

export const hudInk = { blank: 1, text: 7, depleted: 10, filled: 13 } as const;
export const barGlyph = { stamina: 11, staminaEnd: 12, life: 13, livesEnd: 14 } as const;
