import { GlyphTile, numberTiles } from './font.js';
import { hudInk, hudLayout } from './hud-layout.js';
import { GameParameters } from '../parameters.js';
import { requiredAt } from '../encoding.js';
import type { Score } from '../session/score-value.js';
import {
  drawScore,
  type InvalidateTiles,
  type TileContext,
  writeOverlayTile,
  writePrimaryTile,
} from '../rendering/tiles.js';

/** What the lives bar reports after a redraw; the time bonus feeds on both values (see PlayerScore). */
export interface DrawnLivesBar {
  lives: number;
  /** The tile cell just left of the bar's blanked cells. */
  cellBeforeBar: number;
}

/** What the view draws on: the tile layers, and the one function that marks drawn tiles for redraw. */
export type HudViewContext = TileContext & { readonly invalidate: InvalidateTiles };

/**
 * Draws the status panel's readouts from domain values: scores, the clock, stamina gauges and
 * lives bars. It owns the tile cells of each named region and the redraws they ask for.
 */
export class HudView {
  constructor(private readonly game: HudViewContext) {}

  showScore(destination: number, score: Score): void {
    drawScore(this.game, destination, score, this.game.invalidate);
  }

  /** The clock is a right-aligned number: leading zeros stay blank and the ones place always shows. */
  showClock(seconds: number): void {
    const tiles = numberTiles(seconds, hudLayout.timer.digits);

    for (let digit = hudLayout.timer.digits - 1; digit >= 0; digit--) {
      const tile = requiredAt(tiles, digit);

      if (requiredAt(this.game.renderer.primaryTiles, hudLayout.timer.at + digit) === tile) {
        continue;
      }

      this.game.renderer.primaryTiles[hudLayout.timer.at + digit] = tile;
      this.game.invalidate(hudLayout.timer.dirty);
    }
  }

  /** Return the clock's cells (and the cells after them) to the blank ink, which hides their digits. */
  resetClockInk(): void {
    this.game.renderer.overlayTiles.fill(
      hudInk.blank,
      hudLayout.timer.at,
      hudLayout.timer.at + hudLayout.timer.resetColorCells,
    );
  }

  /** Toggle the clock between the text ink and the blank ink, which makes it blink. */
  flashClock(): void {
    const ink = requiredAt(this.game.renderer.overlayTiles, hudLayout.timer.at) ^ hudInk.text;

    this.game.renderer.overlayTiles.fill(
      ink,
      hudLayout.timer.at,
      hudLayout.timer.at + hudLayout.timer.digits,
    );

    this.game.invalidate(hudLayout.timer.dirty);
  }

  /** The stage-complete screen shows the seconds left by copying the clock's digits to its bonus line. */
  copyClockToTimeBonus(): void {
    const { primaryTiles } = this.game.renderer;

    for (let digit = hudLayout.timer.digits - 1; digit >= 0; digit--) {
      primaryTiles[hudLayout.timeBonusDigits.at + digit] = requiredAt(
        primaryTiles,
        hudLayout.timer.at + digit,
      );
    }

    this.game.invalidate(hudLayout.timeBonusDigits.dirty);
  }

  /** The menu leaves the rows holding the title's second half in the blank ink. */
  blankMenuTitleInk(): void {
    this.game.renderer.overlayTiles.fill(
      hudInk.blank,
      hudLayout.menuBlankInkRows.from,
      hudLayout.menuBlankInkRows.to,
    );
  }

  /** An empty gauge: the full row of segments in the filled ink, closed by the end cap. */
  showStaminaFrame(destination: number): void {
    for (let cell: number = hudLayout.stamina.segments; cell >= 0; cell--) {
      writePrimaryTile(
        this.game,
        destination + cell,
        cell === hudLayout.stamina.segments ? GlyphTile.staminaEnd : GlyphTile.staminaSegment,
        this.game.invalidate,
      );
      this.game.renderer.overlayTiles[destination + cell] = hudInk.filled;
    }
  }

  /** Fill as many segments as there is stamina; a value beyond the gauge leaves it as it was. */
  showStamina(destination: number, stamina: number): void {
    if (stamina > hudLayout.stamina.segments) {
      return;
    }

    for (let cell = 0; cell < hudLayout.stamina.segments; cell++) {
      writeOverlayTile(
        this.game,
        destination + cell,
        cell < stamina ? hudInk.filled : hudInk.depleted,
        this.game.invalidate,
      );
    }
  }

  showLives(rightCell: number, lives: number): DrawnLivesBar {
    const { primaryTiles, overlayTiles } = this.game.renderer;
    const hasLives = lives > 0;
    // An empty bar has no end cap and clears one fewer cell on the left.
    const leftCell = rightCell - GameParameters.player.maxLives - Number(hasLives);

    primaryTiles.fill(0, leftCell, rightCell + 1);

    if (hasLives) {
      primaryTiles.fill(GlyphTile.lifeSegment, rightCell - lives, rightCell);
      primaryTiles[rightCell] = GlyphTile.livesEnd;
      overlayTiles.fill(hudInk.filled, rightCell - lives, rightCell + 1);
    }

    for (const area of hudLayout.livesRedraw) {
      this.game.invalidate(area);
    }

    return { lives, cellBeforeBar: leftCell - 1 };
  }
}
