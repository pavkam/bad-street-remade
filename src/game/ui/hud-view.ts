import { GlyphTile, numberTiles } from './font.js';
import { hudInk, hudLayout, playerPanel, STAGE_NUMBER_CELLS } from './hud-layout.js';
import type { PlayerOrdinal } from '../session/player-ordinal.js';
import { GameParameters } from '../parameters.js';
import { requiredAt } from '../encoding.js';
import { Ink } from '../rendering/palette.js';
import { TileGrid } from '../rendering/video-format.js';
import type { Score } from '../session/score-value.js';
import {
  drawScore,
  type TileContext,
  writeOverlayTile,
  writePrimaryTile,
} from '../rendering/tiles.js';

/** What the lives bar reports after a redraw; the time bonus counts its rounds by it (see PlayerScore). */
export interface DrawnLivesBar {
  lives: number;
}

/**
 * Draws the status panel's readouts from domain values: scores, the clock, stamina gauges and
 * lives bars. It owns the tile cells of each named region and the redraws they ask for.
 */
export class HudView {
  constructor(private readonly game: TileContext) {}

  showScore(destination: number, score: Score): void {
    drawScore(this.game, destination, score);
    this.game.renderer.hudShown.scores[destination === hudLayout.playerOne.score ? 0 : 1] = score;
  }

  /**
   * The clock is a right-aligned number: leading zeros stay blank and the ones place always shows. Only
   * the digits that differ from the ones shown are written, and each asks for a repaint.
   */
  showClock(seconds: number): void {
    const { hudShown, primaryTiles } = this.game.renderer;
    const tiles = numberTiles(seconds, hudLayout.timer.digits);
    const shown = hudShown.clockTiles();

    for (let digit = hudLayout.timer.digits - 1; digit >= 0; digit--) {
      const tile = requiredAt(tiles, digit);

      if (requiredAt(shown, digit) === tile) {
        continue;
      }

      primaryTiles[hudLayout.timer.at + digit] = tile;
      this.game.invalidateTiles(hudLayout.timer.dirty);
    }

    hudShown.clockSeconds = seconds;
  }

  /**
   * The stage number goes on the active player's panel (the unassigned indicator for a player without
   * one) and the other panel's number is blank; the record keeps whose panel shows which number.
   */
  showStageNumber(player: PlayerOrdinal, stageNumber: number): void {
    const { hudShown, primaryTiles } = this.game.renderer;
    const panel = playerPanel(player);
    const destination = panel?.stageOnes ?? hudLayout.unassignedIndicator;
    const other = (panel === hudLayout.playerOne ? hudLayout.playerTwo : hudLayout.playerOne)
      .stageOnes;
    const [tens, ones] = numberTiles(stageNumber, STAGE_NUMBER_CELLS);

    primaryTiles[destination] = ones ?? 0;
    primaryTiles[destination - 1] = tens ?? 0;
    primaryTiles[other - 1] = 0;
    primaryTiles[other] = 0;
    hudShown.stageNumber = { player, number: stageNumber };
  }

  /** Return the clock's cells (and the cells after them) to the blank ink, which hides their digits. */
  resetClockInk(): void {
    this.game.renderer.hudShown.clockInk = hudInk.blank;
    this.game.renderer.overlayTiles.fill(
      hudInk.blank,
      hudLayout.timer.at,
      hudLayout.timer.at + hudLayout.timer.resetColorCells,
    );
  }

  /** Toggle the clock between the text ink and the blank ink, which makes it blink. */
  flashClock(): void {
    const { hudShown } = this.game.renderer;
    const ink = hudShown.clockInk ^ hudInk.text;

    hudShown.clockInk = ink;
    this.game.renderer.overlayTiles.fill(
      ink,
      hudLayout.timer.at,
      hudLayout.timer.at + hudLayout.timer.digits,
    );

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
    const { hudShown } = this.game.renderer;
    const gauge =
      destination === hudLayout.stamina.player ? hudShown.playerGauge : hudShown.opponentGauge;

    gauge.framed = true;
    gauge.filled = hudLayout.stamina.segments;

    for (let cell: number = hudLayout.stamina.segments; cell >= 0; cell--) {
      writePrimaryTile(
        this.game,
        destination + cell,
        cell === hudLayout.stamina.segments ? GlyphTile.staminaEnd : GlyphTile.staminaSegment,
      );
      this.game.renderer.overlayTiles[destination + cell] = hudInk.filled;
    }
  }

  /** Fill as many segments as there is stamina; a value beyond the gauge leaves it as it was. */
  showStamina(destination: number, stamina: number): void {
    if (stamina > hudLayout.stamina.segments) {
      return;
    }

    const { hudShown } = this.game.renderer;

    (destination === hudLayout.stamina.player
      ? hudShown.playerGauge
      : hudShown.opponentGauge
    ).filled = stamina;

    for (let cell = 0; cell < hudLayout.stamina.segments; cell++) {
      writeOverlayTile(
        this.game,
        destination + cell,
        cell < stamina ? hudInk.filled : hudInk.depleted,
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

    this.game.renderer.hudShown.lives[rightCell === hudLayout.playerOne.livesRight ? 0 : 1] = lives;

    for (const area of hudLayout.livesRedraw) {
      this.game.invalidateTiles(area);
    }

    return { lives };
  }
}
