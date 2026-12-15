import type { Facing } from '../../entities/motion-rules.js';
import type { TileRectangle } from '../tiles.js';
import { BYTE_MASK } from '../../encoding.js';
import { SPRITE_ORIGIN } from '../../world/projection.js';

/** An entity view keeps sprite columns and rows offset by the sprite origin, as the original did. */
export const SPRITE_MARGIN_COLUMNS = SPRITE_ORIGIN.columns;
export const SPRITE_MARGIN_ROWS = SPRITE_ORIGIN.rows;

/** Entity slots in the order their sprites are drawn: the player's slot (4) is on top. */
export const SPRITE_DRAW_ORDER = [3, 2, 1, 0, 4] as const;

/** A `rendererResponseCount` with its high bit set: no response is pending. */
export const RESPONSE_IDLE = 255;

/** The tile glyph whose eight bytes are the live edge mask (see `EDGE_MASK_CELL`). */
export const EDGE_MASK_GLYPH = 255;
/** The first of the eight tile-plane bytes the edge-mask glyph reads. */
export const EDGE_MASK_CELL = 1016;
/** The box of a view with nothing drawn: its left and top are past the picture, so any real box merges over it. */
export const EMPTY_BOX = { left: BYTE_MASK, right: 0, top: BYTE_MASK, bottom: 0 } as const;

/** The owner of one artwork cell and the tile it shows. */
export interface AssetTileOwner {
  savedOwner: number;
  owner: number;
  tile: number;
}
/** What was last drawn for an entity slot, and the box that must be repainted around it. */
export interface EntityRenderView {
  originCorrection: number;
  /** Where the sprite was drawn, in byte columns and rows; `EMPTY_BOX` while nothing is drawn. */
  box: TileRectangle;
  previousRole: number;
  previousProjectedX: number;
  previousY: number;
  previousFacing: Facing;
  frame: number;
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
