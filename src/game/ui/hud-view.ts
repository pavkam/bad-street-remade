import { numberTiles } from './font.js';
import { hudInk, hudLayout } from './hud-layout.js';
import type { PlayerOrdinal } from '../session/player-ordinal.js';
import { requiredAt } from '../encoding.js';
import { Ink } from '../rendering/palette.js';
import { TileGrid } from '../rendering/video-format.js';
import type { Score } from '../session/score-value.js';
import type { ScreenLine } from './screen-text.js';
import type { TileContext, TileRectangle } from '../rendering/scene/repaint-box.js';
import { type HudCells, hudCells, scoreTiles } from './hud-picture.js';

/** What the lives bar reports after a redraw; the time bonus counts its rounds by it (see PlayerScore). */
export interface DrawnLivesBar {
  lives: number;
}

/**
/** The rectangle of one glyph cell of the tile grid, which a repaint asks for. */
function cellRectangle(cell: number): TileRectangle {
  const top = Math.floor(cell / TileGrid.Columns) * TileGrid.TileHeight;
  const left = (cell % TileGrid.Columns) * TileGrid.SceneTileWidth;

  return { left, right: left + TileGrid.SceneTileWidth, top, bottom: top + TileGrid.TileHeight };
}

/**
 * Keeps the status panel's values (`HudShown`) and asks for the repaints their changes need. The
 * panel's picture is painted from the values; a change that alters a cell's glyph (or, for a gauge,
 * its ink) asks for that cell to be repainted, which the repaint box (picture-holds-cells) reads.
 */
export class HudView {
  constructor(private readonly game: TileContext) {}

  /** The cells the values show now. */
  private cells(): HudCells {
    return hudCells(this.game.renderer.hudShown);
  }

  /** Ask for a repaint of each of the cells, in this order, whose glyph is not what it was. */
  private repaintChangedGlyphs(before: HudCells, cells: Iterable<number>): void {
    const after = this.cells();

    for (const cell of cells) {
      if (before.glyphs[cell] !== after.glyphs[cell]) {
        this.game.invalidateTiles(cellRectangle(cell));
      }
    }
  }

  /** Change the values, then repaint the cells of the lines of text that the change altered. */
  changeText(lines: readonly ScreenLine[], origin: number, change: () => void): void {
    const before = this.cells();

    change();

    this.repaintChangedGlyphs(
      before,
      lines.flatMap((line) =>
        line.glyphs.map((_, index) => origin + line.row * TileGrid.Columns + line.column + index),
      ),
    );
  }

  showScore(destination: number, score: Score): void {
    const before = this.cells();

    this.game.renderer.hudShown.scores[destination === hudLayout.playerOne.score ? 0 : 1] = score;

    this.repaintChangedGlyphs(
      before,
      scoreTiles(score).map((_, cursor) => destination + cursor),
    );
  }

  /**
   * The clock is a right-aligned number: leading zeros stay blank and the ones place always shows. Only
   * the digits that differ from the ones shown are written, and each asks for a repaint.
   */
  showClock(seconds: number): void {
    const { hudShown } = this.game.renderer;
    const tiles = numberTiles(seconds, hudLayout.timer.digits);
    const shown = hudShown.clockTiles();

    for (let digit = hudLayout.timer.digits - 1; digit >= 0; digit--) {
      const tile = requiredAt(tiles, digit);

      if (requiredAt(shown, digit) === tile) {
        continue;
      }

      this.game.invalidateTiles(hudLayout.timer.dirty);
    }

    hudShown.clockSeconds = seconds;
  }

  /**
   * The stage number goes on the active player's panel (the unassigned indicator for a player without
   * one) and the other panel's number is blank; the record keeps whose panel shows which number.
   */
  showStageNumber(player: PlayerOrdinal, stageNumber: number): void {
    this.game.renderer.hudShown.stageNumber = { player, number: stageNumber };
  }

  /** Return the clock's cells (and the cells after them) to the blank ink, which hides their digits. */
  resetClockInk(): void {
    this.game.renderer.hudShown.clockInk = hudInk.blank;
  }

  /** Toggle the clock between the text ink and the blank ink, which makes it blink. */
  flashClock(): void {
    const { hudShown } = this.game.renderer;
    const ink = hudShown.clockInk ^ hudInk.text;

    hudShown.clockInk = ink;

    this.game.invalidateTiles(hudLayout.timer.dirty);
  }

  /** The stage-complete screen shows the seconds left by copying the clock's digits to its bonus line. */
  copyClockToTimeBonus(): void {
    const { at } = hudLayout.timeBonusDigits;

    this.game.renderer.backdrop.show(
      [
        {
          column: at % TileGrid.Columns,
          row: Math.floor(at / TileGrid.Columns),
          glyphs: this.game.renderer.hudShown.clockTiles(),
        },
      ],
      Ink.yellow,
    );
  }

  /** An empty gauge: the full row of segments in the filled ink, closed by the end cap. */
  showStaminaFrame(destination: number): void {
    const { hudShown } = this.game.renderer;
    const gauge =
      destination === hudLayout.stamina.player ? hudShown.playerGauge : hudShown.opponentGauge;
    const before = this.cells();

    gauge.framed = true;
    gauge.filled = hudLayout.stamina.segments;

    this.repaintChangedGlyphs(
      before,
      Array.from(
        { length: hudLayout.stamina.segments + 1 },
        (_, cell) => destination + cell,
      ).reverse(),
    );
  }

  /** Fill as many segments as there is stamina; a value beyond the gauge leaves it as it was. */
  showStamina(destination: number, stamina: number): void {
    if (stamina > hudLayout.stamina.segments) {
      return;
    }

    const { hudShown } = this.game.renderer;
    const before = this.cells();

    (destination === hudLayout.stamina.player
      ? hudShown.playerGauge
      : hudShown.opponentGauge
    ).filled = stamina;

    const after = this.cells();

    for (let cell = 0; cell < hudLayout.stamina.segments; cell++) {
      if (before.inks[destination + cell] !== after.inks[destination + cell]) {
        this.game.invalidateTiles(cellRectangle(destination + cell));
      }
    }
  }

  showLives(rightCell: number, lives: number): DrawnLivesBar {
    this.game.renderer.hudShown.lives[rightCell === hudLayout.playerOne.livesRight ? 0 : 1] = lives;

    for (const area of hudLayout.livesRedraw) {
      this.game.invalidateTiles(area);
    }

    return { lives };
  }
}
