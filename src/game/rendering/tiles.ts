import type { TileText } from '../../data/tile-text.js';
import { TileGrid } from './video-format.js';
import { BYTE_MASK, LOW_NIBBLE_MASK, requiredAt, WORD_MASK } from '../encoding.js';

import type { GameComponents } from '../components.js';

export interface TileRectangle {
  left: number;
  right: number;
  top: number;
  bottom: number;
}
export type InvalidateTiles = (rectangle: TileRectangle) => void;
export function invalidateTileRectangle(index: number, invalidate: InvalidateTiles): void {
  const top =
    ((Math.floor(index / TileGrid.Columns) & BYTE_MASK) * TileGrid.TileHeight) & BYTE_MASK;
  const left = ((index % TileGrid.Columns) * TileGrid.SceneTileWidth) & BYTE_MASK;

  invalidate({ left, right: (left + 4) & BYTE_MASK, top, bottom: (top + 8) & BYTE_MASK });
}

export function writePrimaryTile(
  state: GameComponents,
  index: number,
  tile: number,
  invalidate: InvalidateTiles,
): boolean {
  const destination = index & WORD_MASK;

  if (requiredAt(state.renderer.primaryTiles, destination) === (tile & BYTE_MASK)) {
    return false;
  }

  state.renderer.primaryTiles[destination] = tile & BYTE_MASK;
  invalidateTileRectangle(index, invalidate);

  return true;
}

export function writeOverlayTile(
  state: GameComponents,
  index: number,
  color: number,
  invalidate: InvalidateTiles,
): boolean {
  const destination = index & WORD_MASK;

  if (requiredAt(state.renderer.overlayTiles, destination) === (color & BYTE_MASK)) {
    return false;
  }

  state.renderer.overlayTiles[destination] = color & BYTE_MASK;
  invalidateTileRectangle(index, invalidate);

  return true;
}

export function drawEncodedTileText(
  state: GameComponents,
  source: TileText,
  destination: number,
  invalidate: InvalidateTiles,
): number {
  for (const cell of source.cells) {
    const tile = typeof cell.tile === 'number' ? cell.tile : cell.tile(state);

    writePrimaryTile(state, destination + cell.offset, tile, invalidate);
  }

  return destination + source.tailOffset;
}

export function fillTileTextSpan(
  state: GameComponents,
  source: TileText,
  destination: number,
  color: number,
): void {
  state.renderer.overlayTiles.fill(color, destination, destination + source.colorSpan);
}

export function drawBcdScore(
  state: GameComponents,
  destination: number,
  invalidate: InvalidateTiles,
): void {
  let significant = false;
  let cursor = 0;

  for (let byte = 2; byte >= 0; byte--) {
    const packed = requiredAt(state.session.active.score, byte);

    for (const digit of [packed >>> 4, packed & LOW_NIBBLE_MASK]) {
      state.hud.scoreDigits[cursor] = digit & 255;
      significant ||= digit !== 0;
      writePrimaryTile(
        state,
        destination + cursor,
        significant || cursor === 5 ? digit + 1 : 0,
        invalidate,
      );
      cursor++;
    }
  }
}

export function drawStaminaBarFrame(
  state: GameComponents,
  destination: number,
  color: number,
  invalidate: InvalidateTiles,
): void {
  for (let cell = 10; cell >= 0; cell--) {
    writePrimaryTile(state, destination + cell, cell === 10 ? 12 : 11, invalidate);
    state.renderer.overlayTiles[(destination & BYTE_MASK) + cell] = color & 255;
  }
}

export function drawStaminaBarFill(
  state: GameComponents,
  destination: number,
  stamina: number,
  invalidate: InvalidateTiles,
): void {
  if ((stamina & BYTE_MASK) >= 11) {
    return;
  }

  for (let cell = 0; cell < 10; cell++) {
    writeOverlayTile(state, destination + cell, cell < stamina ? 13 : 10, invalidate);
  }
}

export interface DrawnLivesBar {
  lives: number;
  nextCell: number;
}

export function drawLivesBar(
  state: GameComponents,
  rightCell: number,
  lives: number,
  invalidate: InvalidateTiles,
): DrawnLivesBar {
  let cell = rightCell & BYTE_MASK;
  let count = 0;

  if (lives !== 0) {
    state.renderer.primaryTiles[cell] = 14;
    state.renderer.overlayTiles[cell] = 13;
    cell = (cell - 1) & BYTE_MASK;
    do {
      state.renderer.primaryTiles[cell] = 13;
      state.renderer.overlayTiles[cell] = 13;
      cell = (cell - 1) & BYTE_MASK;
      count = (count + 1) & BYTE_MASK;
    } while (count !== lives);
  }

  do {
    state.renderer.primaryTiles[cell] = 0;
    cell = (cell - 1) & BYTE_MASK;
    count = (count + 1) & BYTE_MASK;
  } while (count !== 6);

  invalidate({ left: 8, right: 32, top: 16, bottom: 24 });
  invalidate({ left: 128, right: 148, top: 16, bottom: 24 });

  return { lives, nextCell: cell };
}
