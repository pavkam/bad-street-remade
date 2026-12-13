import { GlyphTile } from '../../data/font.js';
import { hudInk, hudLayout } from '../../data/hud-layout.js';
import type { ScreenLine } from '../../data/screen-text.js';
import { MAX_PLAYER_LIVES } from '../game-rules.js';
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

export function drawScreenText(
  state: GameComponents,
  lines: readonly ScreenLine[],
  invalidate: InvalidateTiles,
  origin = 0,
  color?: number,
): void {
  for (const line of lines) {
    const start = origin + line.row * TileGrid.Columns + line.column;
    let cursor = start;

    for (const glyph of line.glyphs) {
      writePrimaryTile(state, cursor, typeof glyph === 'number' ? glyph : glyph(state), invalidate);
      cursor++;
    }

    if (color !== undefined) {
      state.renderer.overlayTiles.fill(color, start, cursor);
    }
  }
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
        significant || cursor === 5 ? GlyphTile.digitZero + digit : GlyphTile.blank,
        invalidate,
      );
      cursor++;
    }
  }
}

export function drawStaminaBarFrame(
  state: GameComponents,
  destination: number,
  invalidate: InvalidateTiles,
): void {
  for (let cell: number = hudLayout.stamina.segments; cell >= 0; cell--) {
    writePrimaryTile(
      state,
      destination + cell,
      cell === hudLayout.stamina.segments ? GlyphTile.staminaEnd : GlyphTile.staminaSegment,
      invalidate,
    );
    state.renderer.overlayTiles[destination + cell] = hudInk.filled;
  }
}

export function drawStaminaBarFill(
  state: GameComponents,
  destination: number,
  stamina: number,
  invalidate: InvalidateTiles,
): void {
  if ((stamina & BYTE_MASK) > hudLayout.stamina.segments) {
    return;
  }

  for (let cell = 0; cell < hudLayout.stamina.segments; cell++) {
    writeOverlayTile(
      state,
      destination + cell,
      cell < stamina ? hudInk.filled : hudInk.depleted,
      invalidate,
    );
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
  const { primaryTiles, overlayTiles } = state.renderer;
  const hasLives = lives > 0;
  // An empty bar has no end cap and clears one fewer cell on the left.
  const leftCell = rightCell - MAX_PLAYER_LIVES - Number(hasLives);

  primaryTiles.fill(0, leftCell, rightCell + 1);

  if (hasLives) {
    primaryTiles.fill(GlyphTile.lifeSegment, rightCell - lives, rightCell);
    primaryTiles[rightCell] = GlyphTile.livesEnd;
    overlayTiles.fill(hudInk.filled, rightCell - lives, rightCell + 1);
  }

  for (const area of hudLayout.livesRedraw) {
    invalidate(area);
  }

  return { lives, nextCell: leftCell - 1 };
}
