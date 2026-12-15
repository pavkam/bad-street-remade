import type { Pose } from '../../actors/sheets.js';
import type { EntityKind } from '../../entities/kinds.js';
import type { Facing } from '../../entities/motion-rules.js';
import type { TileRectangle } from '../tiles.js';
import { BYTE_MASK } from '../../encoding.js';
import { SPRITE_ORIGIN } from '../../world/projection.js';

/** An entity view keeps sprite columns and rows offset by the sprite origin, as the original did. */
export const SPRITE_MARGIN_COLUMNS = SPRITE_ORIGIN.columns;
export const SPRITE_MARGIN_ROWS = SPRITE_ORIGIN.rows;

/** The world is two pages of 256 scene units; a position past the first page is the low byte and a page flag. */
export const PAGE_UNITS = 256;
/** Row addresses snap to even rows by clearing the lowest bit of the byte. */
export const EVEN_ROW_MASK = 254;

/**
 * Entity slots in the order their sprites are drawn: slot 4, where launched things go first, is
 * drawn last and so on top.
 */
export const SPRITE_DRAW_ORDER = [3, 2, 1, 0, 4] as const;

/**
 * The box of a view with nothing drawn: its left and top are past the picture, so any real box
 * merges over it.
 */
export const EMPTY_BOX = { left: BYTE_MASK, right: 0, top: BYTE_MASK, bottom: 0 } as const;

/** The owner of one artwork cell and the tile it shows. */
export interface AssetTileOwner {
  /** The entity slot that owns the cell, or undefined for a cell nobody owns. */
  savedOwner: number | undefined;
  owner: number | undefined;
  tile: number;
}
/** What was last drawn for an entity slot, and the box that must be repainted around it. */
export interface EntityRenderView {
  originCorrection: number;
  /** Where the sprite was drawn, in byte columns and rows; `EMPTY_BOX` while nothing is drawn. */
  box: TileRectangle;
  previousRole: EntityKind | undefined;
  previousProjectedX: number;
  previousY: number;
  previousFacing: Facing;
  /** The pose drawn last; none while the view holds nothing. */
  pose: Pose | undefined;
  dirty: boolean;
  /** The area to repaint when the view changed: its old and new extents widened by the margins. */
  dirtyBox: TileRectangle;
}
/** The position of the tile walk over the current rectangle. */
export interface TileCursor {
  tileLine: number;
  tileRow: number;
  colorRow: number;
  firstTileColumn: number;
  rectangleWidth: number;
  paletteRow: number;
}
export type BackgroundSource = 'tiles' | 'cache';
