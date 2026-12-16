import { hudLayout } from '../../ui/hud-layout.js';
import { gaugeSegments, type HudShown } from '../../ui/hud-shown.js';
import { Screen } from '../screen.js';
import { TileGrid } from '../video-format.js';
import { EMPTY_BOX } from './view.js';

import type { SceneRenderer } from './renderer.js';

/** A rectangle of the picture, in byte columns and lines; `right` and `bottom` are exclusive. */
export interface TileRectangle {
  left: number;
  right: number;
  top: number;
  bottom: number;
}
export type InvalidateTiles = (rectangle: TileRectangle) => void;

/** What the panel's drawing needs of the game: what it shows and the repaint it asks for. */
export interface TileContext {
  readonly renderer: Pick<SceneRenderer, 'hudShown' | 'backdrop'>;
  /** Marks a rectangle for repaint at the next scene frame. */
  readonly invalidateTiles: InvalidateTiles;
}

/** The first cell and the number of cells of the opponent's stamina gauge, the one group whose picture lags what it holds. */
const GAUGE = { first: hudLayout.stamina.opponent, count: hudLayout.stamina.segments } as const;

/** A camera step reveals four byte columns at the right edge. */
const REVEALED_COLUMNS = 4;

/**
 * Rule picture-holds-cells: the original repainted a rectangle around what it had
 * written in a frame, so a cell of the opponent's stamina gauge that was written without a repaint
 * request (the gauge's frame is written in the filled ink silently) keeps its old picture until
 * a later frame's rectangle covers it. This class keeps the rectangle and what the gauge's cells
 * show, a segment at a time; it is the only place that does, so removing the file and its calls
 * makes the gauge show its values at once.
 *
 * Comparing every presented picture of every recorded tape with the panel's values found no other cell
 * whose picture lags (the clock's digits wait for the street instead, see `HudShown`; the stage
 * start message is repainted at once, its writer being still-camera and repainted in its first
 * frame).
 */
export class RepaintBox {
  /** The union of every rectangle asked for since the last frame (all of it until the first frame). */
  box: TileRectangle = { ...Screen.bounds };

  constructor(private readonly hud: HudShown) {}

  /** Fold a rectangle the panel asked to have repainted into the box. */
  invalidate(rectangle: TileRectangle): void {
    const { box } = this;

    box.left = Math.min(box.left, rectangle.left);
    box.right = Math.max(box.right, rectangle.right);
    box.top = Math.min(box.top, rectangle.top);
    box.bottom = Math.max(box.bottom, rectangle.bottom);
  }

  /**
   * Before the street scrolls, a box that stays inside the HUD rows is shown (not while rendering
   * is off) and cleared.
   */
  repaintBeforeScroll(renderingEnabled: boolean): void {
    const { box } = this;

    if (box.top < Screen.hud.bottom && box.bottom <= Screen.hud.bottom) {
      if (renderingEnabled) {
        this.showGaugeInBox();
      }

      Object.assign(box, EMPTY_BOX);
    }
  }

  /** At the end of the frame the picture takes the gauge's cells inside the box, which is then empty. */
  repaintAtFrameEnd(): void {
    this.showGaugeInBox();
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

  private showGaugeInBox(): void {
    const { box } = this;
    const lastRow = Math.floor((Math.min(box.bottom, Screen.height) - 1) / TileGrid.TileHeight);
    const firstRow = Math.floor(box.top / TileGrid.TileHeight);
    const firstColumn = Math.floor(box.left / TileGrid.SceneTileWidth);
    const lastColumn = Math.floor(
      (Math.min(box.right, Screen.columns) - 1) / TileGrid.SceneTileWidth,
    );
    const drawn = gaugeSegments(this.hud.opponentGauge);

    for (let segment = 0; segment < GAUGE.count; segment++) {
      const cell = GAUGE.first + segment;
      const row = Math.floor(cell / TileGrid.Columns);
      const column = cell % TileGrid.Columns;

      if (row >= firstRow && row <= lastRow && column >= firstColumn && column <= lastColumn) {
        this.hud.opponentShown[segment] = drawn[segment] ?? 'empty';
      }
    }
  }
}
