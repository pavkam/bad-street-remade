import { requiredAt } from '../../encoding.js';
import { hudLayout } from '../../ui/hud-layout.js';
import { Screen } from '../screen.js';
import { TileGrid } from '../video-format.js';
import { EMPTY_BOX } from './view.js';

import type { TileRectangle } from '../tiles.js';

/** The first cell and the number of cells of the opponent's stamina gauge, the one group whose picture lags its plane. */
const GAUGE = { first: hudLayout.stamina.opponent, count: hudLayout.stamina.segments } as const;

/** A camera step reveals four byte columns at the right edge. */
const REVEALED_COLUMNS = 4;

/**
 * Rule repaint-box (picture-holds-cells): the original repainted a rectangle around what it had
 * written in a frame, so a cell of the opponent's stamina gauge that was written without a repaint
 * request (the gauge's frame is written in the filled ink silently) keeps its old picture until
 * a later frame's rectangle covers it. This class keeps the rectangle and what the gauge's cells
 * show, a segment at a time; it is the only place that does, so removing the file and its calls
 * makes the gauge show the planes at once.
 *
 * Comparing every presented picture of every recorded tape with the planes found no other cell
 * whose picture lags (the clock's digits wait for the street instead, see `HudShown`; the stage
 * start message is repainted at once, its writer being still-camera and repainted in its first
 * frame).
 */
export class RepaintBox {
  /** The union of every rectangle asked for since the last frame (all of it until the first frame). */
  box: TileRectangle = { ...Screen.bounds };
  private readonly shownGlyphs = new Uint8Array(GAUGE.count);
  private readonly shownInks = new Uint8Array(GAUGE.count);

  constructor(
    private readonly planes: {
      readonly primaryTiles: Uint8Array;
      readonly overlayTiles: Uint8Array;
    },
  ) {}

  /** Fold a rectangle a tile writer asked to have redrawn into the box. */
  invalidate(rectangle: TileRectangle): void {
    const { box } = this;

    box.left = Math.min(box.left, rectangle.left);
    box.right = Math.max(box.right, rectangle.right);
    box.top = Math.min(box.top, rectangle.top);
    box.bottom = Math.max(box.bottom, rectangle.bottom);
  }

  /** The glyph the picture shows for a gauge cell, or undefined for a cell the picture takes from the plane. */
  glyphOf(cell: number): number | undefined {
    return cell >= GAUGE.first && cell < GAUGE.first + GAUGE.count
      ? requiredAt(this.shownGlyphs, cell - GAUGE.first)
      : undefined;
  }

  /** The ink the picture shows for a gauge cell, or undefined for a cell the picture takes from the plane. */
  inkOf(cell: number): number | undefined {
    return cell >= GAUGE.first && cell < GAUGE.first + GAUGE.count
      ? requiredAt(this.shownInks, cell - GAUGE.first)
      : undefined;
  }

  /**
   * Before the street scrolls, a box that stays inside the HUD rows is shown (not while rendering
   * is off) and cleared.
   */
  repaintBeforeScroll(renderingEnabled: boolean): void {
    const { box } = this;

    if (box.top < Screen.hud.bottom && box.bottom <= Screen.hud.bottom) {
      if (renderingEnabled) {
        this.showPlanesInBox();
      }

      Object.assign(box, EMPTY_BOX);
    }
  }

  /** At the end of the frame the picture takes the planes of the cells inside the box, which is then empty. */
  repaintAtFrameEnd(): void {
    this.showPlanesInBox();
    Object.assign(this.box, EMPTY_BOX);
  }

  /**
   * The street has scrolled: its whole height is shown again, and the column the scroll revealed
   * (the last four) is what is left to repaint. This replaces the box's columns, so what was asked
   * for elsewhere in the HUD rows that frame is not repainted (rule scroll-drops-invalidation).
   */
  scrolled(): void {
    const { box } = this;

    box.left = Screen.columns - REVEALED_COLUMNS;
    box.right = Screen.columns;
    box.top = Math.min(Screen.street.top, box.top);
    box.bottom = Screen.height;
  }

  private showPlanesInBox(): void {
    const { box } = this;
    const lastRow = Math.floor((Math.min(box.bottom, Screen.height) - 1) / TileGrid.TileHeight);
    const firstRow = Math.floor(box.top / TileGrid.TileHeight);
    const firstColumn = Math.floor(box.left / TileGrid.SceneTileWidth);
    const lastColumn = Math.floor(
      (Math.min(box.right, Screen.columns) - 1) / TileGrid.SceneTileWidth,
    );

    for (let segment = 0; segment < GAUGE.count; segment++) {
      const cell = GAUGE.first + segment;
      const row = Math.floor(cell / TileGrid.Columns);
      const column = cell % TileGrid.Columns;

      if (row >= firstRow && row <= lastRow && column >= firstColumn && column <= lastColumn) {
        this.shownGlyphs[segment] = requiredAt(this.planes.primaryTiles, cell);
        this.shownInks[segment] = requiredAt(this.planes.overlayTiles, cell);
      }
    }
  }
}
