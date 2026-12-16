import type { Pose } from '../../actors/sheets.js';
import type { EntityKind } from '../../entities/kinds.js';
import type { Facing } from '../../entities/motion-rules.js';
import { BYTE_MASK } from '../../encoding.js';
import { SPRITE_ORIGIN } from '../../world/projection.js';

/** An entity's picture is placed this many byte columns and rows (the sprite origin) from its position. */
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

/** The union box with nothing in it: its left and top are past the picture, so any real rectangle widens it. */
export const EMPTY_BOX = { left: BYTE_MASK, right: 0, top: BYTE_MASK, bottom: 0 } as const;

/** The owner of one artwork cell and the tile it shows. */
export interface AssetTileOwner {
  /** The entity slot that owns the cell, or undefined for a cell nobody owns. */
  savedOwner: number | undefined;
  owner: number | undefined;
  tile: number;
}
/**
 * The player's origin correction, which is taken from its pose when its drawn pose changes and kept
 * until the next change (it is not a function of the current pose).
 */
export interface PlayerOrigin {
  /** The drawn pose the correction was taken at; none while nothing is drawn. */
  pose: Pose | undefined;
  correction: number;
}

/**
 * What a slot drew last frame. Two rules of the original need it: a sprite is repainted only down to
 * the lower of its old and new bottoms (rule sprite-repaint-bottom), and one that did not change keeps
 * the part of it over the HUD rows where it was while the street scrolls (rule hud-rows-do-not-scroll).
 */
export interface SpriteMemory {
  role: EntityKind | undefined;
  column: number;
  row: number;
  facing: Facing;
  pose: Pose | undefined;
  /** The bottom of its box, 0 while nothing is drawn. */
  bottom: number;
  /** Byte columns its HUD-rows part lags behind the rest, from street scrolls it did not follow. */
  hudLag: number;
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
