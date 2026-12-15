import { ArtworkVariant } from '../../../data/artwork-rules.js';
import { EDGE_MASK_ARTWORK_CELLS } from '../../../data/entity-rules.js';
import { type DisplayProfile, Picture, SPECIAL_TILE_COLOR_BIT, TileGrid } from '../video-format.js';
import { copyPixels } from '../pixels.js';
import { paintStreetLine, paintStreetRectangle, type StreetEntry } from './street-picture.js';
import { EntityRole, Facing, FrameState } from '../../game-rules.js';
import { lineOffset, scrollStreetLines, type VideoBuffers } from '../video-buffers.js';
import { BYTE_MASK, LOW_NIBBLE_MASK, requiredAt, toByte } from '../../encoding.js';
import type { GameComponents } from '../../components.js';
import type { IndexedBitmap } from '../../../resources.js';
import { drawCgaSpans } from '../raster/cga-spans.js';
import type { TileRectangle } from '../tiles.js';

const TILE_SIDE = 8;
/** The first line of the street; the lines above it hold the HUD. */
const STREET_FIRST_LINE = 32;
/**
 * A repaint that reaches into the HUD rows is widened by one tile (eight units) on its right, so
 * the live edge-mask glyph on the last HUD tile row is redrawn with it.
 */
const HUD_REPAINT_EXTRA_UNITS = 8;

/** An entity view keeps sprite columns and rows offset by these margins, as the original did. */
export const SPRITE_MARGIN_COLUMNS = 12;
export const SPRITE_MARGIN_ROWS = 50;
/** Entity slots in the order their sprites are drawn: the player's slot (4) is on top. */
export const SPRITE_DRAW_ORDER = [3, 2, 1, 0, 4] as const;
/** The playfield in the byte columns and rows of the original. */
const PLAYFIELD_COLUMNS = 160;
const PLAYFIELD_ROWS = 200;
/** A camera step reveals four byte columns at the right edge. */
const REVEALED_COLUMNS = 4;
/** The prop's anchor row snaps to even rows. */
const REGION_Y_ALIGNMENT = 254;

/** A `rendererResponseCount` with its high bit set: no response is pending. */
export const RESPONSE_IDLE = 255;
/** The frames a boundary response holds off the next one for, once it has started the frame shake. */
const BOUNDARY_RESPONSE_SHAKE_COUNT = 10;
const TILE_LAYER_CELLS = 1024;

/** The tile glyph whose eight bytes are the live edge mask (see `EDGE_MASK_CELL`). */
export const EDGE_MASK_GLYPH = 255;
/** The box of a view with nothing drawn: its left and top are past the picture, so any real box merges over it. */
export const EMPTY_BOX = { left: 255, right: 0, top: 255, bottom: 0 } as const;

export const EDGE_MASK_CELL = 1016;
const PLAYER_ORIGIN_CORRECTION = 6;

/** The owner of one artwork cell and the tile it shows. */
export interface AssetTileOwner {
  savedOwner: number;
  owner: number;
  tile: number;
}
/** What was last drawn for an entity slot, and the box that must be repainted around it. */
export interface EntityRenderView {
  originCorrection: number;
  left: number;
  right: number;
  top: number;
  bottom: number;
  previousRole: number;
  previousProjectedX: number;
  previousY: number;
  previousFacing: Facing;
  frame: number;
  dirty: boolean;
  dirtyLeft: number;
  dirtyRight: number;
  dirtyTop: number;
  dirtyBottom: number;
}
export type BackgroundSource = 'tiles' | 'cache';

/** SceneRenderer owns the tile planes, repaint bookkeeping and the draw into the work layers. */
export class SceneRenderer {
  street: StreetEntry | undefined;
  /** Mutable tile planes are renderer state; bitmap images remain shared read-only artwork. */
  primaryTiles = new Uint8Array(TILE_LAYER_CELLS);
  overlayTiles = new Uint8Array(TILE_LAYER_CELLS);
  glyphs: readonly IndexedBitmap[] = [];

  readGlyphRow(glyph: number, row: number): number {
    if (glyph === EDGE_MASK_GLYPH) {
      return requiredAt(this.primaryTiles, EDGE_MASK_CELL + row);
    }

    const image = requiredAt(this.glyphs, glyph);
    let mask = 0;

    for (let x = 0; x < TILE_SIDE; x++) {
      mask = (mask << 1) | requiredAt(image.pixels, row * TILE_SIDE + x);
    }

    return mask;
  }

  /** The whole playfield is pending until the first frame has been drawn. */
  pendingBounds = { left: 0, right: PLAYFIELD_COLUMNS, top: 0, bottom: PLAYFIELD_ROWS };
  flushBounds = { left: 0, right: 0, top: 0, bottom: 0 };
  profile: DisplayProfile | null = null;
  clipLeft = 0;
  clipRight = 0;
  clipTop = 0;
  clipBottom = 0;
  /**
   * The scene's response countdown: a value with the high bit set means idle; otherwise a hit or
   * side response is pending (it counts down once per update, and a pending one also draws the
   * frame shake).
   */
  rendererResponseCount = 0;
  /**
   * Whether a boundary response is held: while one is, a sprite crossing the scene boundary does
   * not start another frame shake. A hit reaction releases it when its skid begins and holds it
   * again before the skid stops; the session holds it at each stage and menu boundary.
   */
  boundaryResponseHeld = false;
  /** Whether the scene draws at all; the session turns it on once the HUD template is built. */
  renderingEnabled = false;
  /**
   * Whether the street prop is drawn with doubled lines. A session and a prop's arrival set it; an
   * impact effect clears it, so the prop is drawn with single lines until the next set.
   */
  propDoubledLines = false;
  /** One record for each of EDGE_MASK_ARTWORK_CELLS, in that order. */
  ownerCells: AssetTileOwner[] = EDGE_MASK_ARTWORK_CELLS.map(() => ({
    savedOwner: 0,
    owner: 0,
    tile: 0,
  }));

  /** An empty view has its box inverted (left > right, top > bottom) so any real box widens it. */
  entityViews: EntityRenderView[] = Array.from({ length: 5 }, (_, slot) => ({
    originCorrection: slot === 0 ? PLAYER_ORIGIN_CORRECTION : 0,
    left: BYTE_MASK,
    right: 0,
    top: BYTE_MASK,
    bottom: 0,
    previousRole: 0,
    previousProjectedX: 0,
    previousY: 0,
    previousFacing: Facing.Right,
    frame: 0,
    dirty: false,
    dirtyLeft: 0,
    dirtyRight: 0,
    dirtyTop: 0,
    dirtyBottom: 0,
  }));

  /** Where each line is in the work buffers; replaced when a profile initialises its buffers. */
  palettes: number[] = Array.from({ length: TileGrid.Columns * TileGrid.PaletteEntries }, () => 0);
  tileColorModes: number[] = Array.from({ length: TileGrid.Columns }, () => 0);
  backgroundColor = 0;
  foregroundColorA = 0;
  foregroundColorB = 0;
  paletteBackground = 0;
  paletteForegroundA = 0;
  paletteForegroundB = 0;
  tileLine = 0;
  firstTileColumn = 0;
  /**
   * Where the next rectangle gets its background: freshly drawn from the tile planes (and then
   * remembered in the cache), or restored from the cache of the last tile draw.
   */
  backgroundSource: BackgroundSource = 'tiles';
  /** Whether the first artwork cell's owner lies beyond the first 256 units of the world. */
  firstBandPastPage = false;
  firstBandX = 0;
  firstBandY = 0;
  framePulse = 0;
  copyBottom = 0;
  copyTop = 0;
  colorRow = 0;
  tileRow = 0;
  rectangleWidth = 0;
  paletteRow = 0;
  constructor(readonly game: GameComponents) {}

  /**
   * Where the prop's anchor row lies. The first artwork cell's owner places it (firstBandX and
   * firstBandY); a placed or active anchor is aligned to an even row, as the original aligned its
   * first repaint region.
   */
  propAnchorY(): number {
    const placed = this.firstBandX !== 0 || this.firstBandPastPage;

    return placed ? this.firstBandY & REGION_Y_ALIGNMENT : this.firstBandY;
  }

  holdBoundaryResponse(): void {
    this.boundaryResponseHeld = true;
  }

  releaseBoundaryResponse(): void {
    this.boundaryResponseHeld = false;
  }

  /** A sprite crossed the scene boundary: shake the frame, unless a response is already held. */
  requestBoundaryResponse(): void {
    if (!this.boundaryResponseHeld) {
      this.rendererResponseCount = BOUNDARY_RESPONSE_SHAKE_COUNT;
      this.boundaryResponseHeld = true;
    }
  }

  drawPropWithDoubledLines(): void {
    this.propDoubledLines = true;
  }

  drawPropWithSingleLines(): void {
    this.propDoubledLines = false;
  }

  /** Clear what a new session must not inherit: the shake request, hit response and colours. */
  resetForNewSession(): void {
    this.rendererResponseCount = 0;
    this.boundaryResponseHeld = false;
    this.backgroundColor = 0;
    this.foregroundColorA = 0;
    this.foregroundColorB = 0;
  }

  setCurrentRectangle(rectangle: TileRectangle): void {
    this.clipLeft = rectangle.left;
    this.clipRight = rectangle.right;
    this.clipTop = rectangle.top;
    this.clipBottom = rectangle.bottom;
  }

  prepareAndRenderTileRectangle(buffers: VideoBuffers): void {
    this.clipRight = Math.min(this.clipRight, TileGrid.Columns * TileGrid.SceneTileWidth);
    this.clipBottom = Math.min(this.clipBottom, TileGrid.Rows * TileGrid.TileHeight);

    if (this.clipLeft >= this.clipRight || this.clipTop >= this.clipBottom) {
      return;
    }

    const street = this.street;

    if (street && this.backgroundSource === 'tiles' && this.clipBottom > STREET_FIRST_LINE) {
      const bottom = this.clipBottom;
      const top = Math.max(STREET_FIRST_LINE, this.clipTop);

      // HUD and the live glyph-255 band finish on row 31.
      if (this.clipTop < STREET_FIRST_LINE) {
        this.clipBottom = STREET_FIRST_LINE;
        this.renderTileRectangle(buffers);
      }

      this.clipBottom = bottom;
      this.clipLeft = Math.floor(this.clipLeft / TileGrid.SceneTileWidth) * TileGrid.SceneTileWidth;
      this.clipRight =
        Math.ceil(this.clipRight / TileGrid.SceneTileWidth) * TileGrid.SceneTileWidth;
      paintStreetRectangle(street, this.game.camera.viewportLeftPixels, buffers, {
        left: this.clipLeft * 2,
        right: this.clipRight * 2,
        top,
        bottom,
      });

      return;
    }

    this.renderTileRectangle(buffers);
  }

  private renderTileRectangle(buffers: VideoBuffers): void {
    const row = Math.floor(this.clipTop / TileGrid.TileHeight) * TileGrid.Columns;

    this.tileLine = this.clipTop % 8;
    this.tileRow = row;

    this.colorRow = row;
    const first = Math.floor(this.clipLeft / TileGrid.SceneTileWidth);
    const last = Math.floor((this.clipRight - 1) / TileGrid.SceneTileWidth);
    const width = last - first + 1;

    this.clipLeft = first * TileGrid.SceneTileWidth;
    this.clipRight = Math.ceil(this.clipRight / TileGrid.SceneTileWidth) * TileGrid.SceneTileWidth;
    this.firstTileColumn = first;
    this.rectangleWidth = width;

    if (this.backgroundSource === 'tiles') {
      const palettes = first * TileGrid.PaletteEntries;

      this.paletteRow = palettes;

      for (let cell = 0; cell < width; cell++) {
        const color = requiredAt(this.overlayTiles, row + first + cell);

        const at = (first + cell) * 4;

        this.palettes[at] = this.paletteBackground;
        this.palettes[at + 1] = this.paletteForegroundA;
        this.palettes[at + 2] = this.paletteForegroundB;
        const special = SPECIAL_TILE_COLOR_BIT & color;

        this.tileColorModes[first + cell] = special;
        this.palettes[at + 3] = (special ^ LOW_NIBBLE_MASK) & color;
      }
    }

    if (buffers.kind === 'ega') {
      this.game.ega.renderEgaRectangleIntoWorkBuffer(buffers);
    } else {
      this.game.cga.renderCgaRectangleIntoWorkBuffer(buffers);
    }
  }

  /** Restore `count` pixels of a line of the work layer from the background: the street where there is one. */
  restoreBackgroundLine(buffers: VideoBuffers, line: number, left: number, count: number): void {
    if (this.street && line >= STREET_FIRST_LINE) {
      paintStreetLine(
        this.street,
        this.game.camera.viewportLeftPixels,
        buffers,
        line,
        left,
        left + count,
      );

      return;
    }

    const offset = lineOffset(line) + left;

    copyPixels(buffers.underlay, buffers.work, offset, offset, count);
  }

  renderAndFlushEnabledRectangle(buffers: VideoBuffers): void {
    if (!this.renderingEnabled) {
      return;
    }

    this.clipRight = Math.min(PLAYFIELD_COLUMNS, this.clipRight);
    this.clipBottom = Math.min(PLAYFIELD_ROWS, this.clipBottom);

    if (this.clipLeft >= this.clipRight || this.clipTop >= this.clipBottom) {
      return;
    }

    const top = this.clipTop;

    this.prepareAndRenderTileRectangle(buffers);
    this.clipTop = top;
    this.copyVideoRectangle(buffers, 0);
  }

  flushCurrentRectangle(buffers: VideoBuffers, verticalOffset = 0): void {
    if (this.clipTop < this.clipBottom && this.clipLeft < this.clipRight) {
      this.copyVideoRectangle(buffers, verticalOffset);
    }
  }

  flushNonemptyRectangleWithinScreenWidth(buffers: VideoBuffers): void {
    this.clipRight = Math.min(this.clipRight, TileGrid.Columns * TileGrid.SceneTileWidth);
    this.flushCurrentRectangle(buffers);
  }

  flushAccumulatedSceneRectangle(buffers: VideoBuffers): void {
    this.setCurrentRectangle(this.flushBounds);
    this.flushNonemptyRectangleWithinScreenWidth(buffers);
  }

  composeEntitySpritesInCurrentRectangle(
    sprites: readonly IndexedBitmap[],
    buffers: VideoBuffers,
  ): void {
    if (this.clipLeft >= this.clipRight || this.clipTop >= this.clipBottom) {
      return;
    }

    const top = this.clipTop;

    this.prepareAndRenderTileRectangle(buffers);
    this.clipTop = top;

    for (const slot of SPRITE_DRAW_ORDER) {
      const view = requiredAt(this.entityViews, slot);
      const entity = requiredAt(this.game.entities.items, slot);

      if (view.previousRole === EntityRole.Unused || view.frame === FrameState.Uninitialized) {
        continue;
      }

      if (
        Math.max(0, view.left - SPRITE_MARGIN_COLUMNS) >= this.clipRight ||
        toByte(view.right - SPRITE_MARGIN_COLUMNS) <= this.clipLeft
      ) {
        continue;
      }

      if (
        toByte(view.top - SPRITE_MARGIN_ROWS) >= this.clipBottom ||
        toByte(view.bottom - SPRITE_MARGIN_ROWS) <= this.clipTop
      ) {
        continue;
      }

      const frame = entity.renderedFrame;
      const rowCount =
        entity.assetVariant === ArtworkVariant.Prop && !this.propDoubledLines ? 1 : 2;

      this.game.spriteRenderer.paintSprite(
        requiredAt(sprites, frame),
        {
          x: view.right - this.game.geometry.frameDefinition(frame).drawn.width,
          y: view.top,
          mirrored: entity.facing !== Facing.Right,
          rowCount,
        },
        (spans, layout) => {
          if (buffers.kind === 'ega') {
            this.game.ega.drawEgaSpans(buffers.work, spans, layout);

            return;
          }

          drawCgaSpans(buffers.work, spans, layout);
        },
      );
    }

    if (this.flushBounds.right !== 0) {
      this.clipBottom = STREET_FIRST_LINE;
    }

    this.flushNonemptyRectangleWithinScreenWidth(buffers);
  }

  renderClippedEntityBackgroundRectangle(
    sprites: readonly IndexedBitmap[],
    buffers: VideoBuffers,
    entity: number,
  ): void {
    const view = requiredAt(this.entityViews, entity);
    const top = Math.max(view.dirtyTop, this.copyTop);

    this.setCurrentRectangle({
      left: view.dirtyLeft,
      right: toByte(view.dirtyRight + (top < STREET_FIRST_LINE ? HUD_REPAINT_EXTRA_UNITS : 0)),
      top,
      bottom: Math.min(view.dirtyBottom, this.copyBottom),
    });
    this.backgroundSource = 'cache';
    this.composeEntitySpritesInCurrentRectangle(sprites, buffers);
    this.backgroundSource = 'tiles';
  }

  scrollVideoWorkBufferRows(buffers: VideoBuffers): void {
    scrollStreetLines(buffers);

    // The whole street is shown again; the column the scroll revealed (the last four) is pending.
    this.flushBounds.left = 0;
    this.flushBounds.right = PLAYFIELD_COLUMNS;
    this.flushBounds.top = STREET_FIRST_LINE;
    this.flushBounds.bottom = PLAYFIELD_ROWS;
    this.pendingBounds.left = PLAYFIELD_COLUMNS - REVEALED_COLUMNS;
    this.pendingBounds.right = PLAYFIELD_COLUMNS;
    this.pendingBounds.top = Math.min(STREET_FIRST_LINE, this.pendingBounds.top);
    this.pendingBounds.bottom = PLAYFIELD_ROWS;
  }

  /**
   * A486: copy the rectangle's work rows into the visible picture, optionally displaced down for
   * a shake. The rectangle covers whole eight-pixel columns; rows displaced off the bottom of the
   * picture are not shown.
   */
  copyVideoRectangle(buffers: VideoBuffers, verticalOffset: number): void {
    const firstUnit = this.clipLeft >>> 2;
    const left = firstUnit * TileGrid.PixelTileWidth;
    const width =
      ((this.clipRight >>> 2) - firstUnit + (this.clipRight & 3 ? 1 : 0)) * TileGrid.PixelTileWidth;

    for (let line = this.clipTop; line < this.clipBottom; line++) {
      const shown = line + verticalOffset;

      if (shown >= Picture.Height) {
        break;
      }

      copyPixels(
        buffers.work,
        buffers.video,
        lineOffset(line) + left,
        shown * Picture.Width + left,
        width,
      );
    }
  }
}
