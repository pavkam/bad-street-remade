import { ArtworkVariant } from '../../../data/artwork-rules.js';
import { RENDER_REGION_MASKS } from '../../../data/drawing-rules.js';
import { type DisplayProfile, Picture, TileGrid } from '../video-format.js';
import { copyPixels } from '../pixels.js';
import { paintStreetLine, paintStreetRectangle, type StreetEntry } from './street-picture.js';
import { EntityRole, Facing } from '../../game-rules.js';
import { lineOffset, scrollStreetLines, type VideoBuffers } from '../video-buffers.js';
import { BYTE_MASK, LOW_NIBBLE_MASK, requiredAt, toByte } from '../../encoding.js';
import type { GameComponents } from '../../components.js';
import type { IndexedBitmap } from '../../../resources.js';
import { drawCgaSpans } from '../raster/cga-spans.js';
import type { TileRectangle } from '../tiles.js';

const TILE_SIDE = 8;
/** The first line of the street; the lines above it hold the HUD. */
const STREET_FIRST_LINE = 32;
/** The playfield in the byte columns and rows of the original, and the margins of sprite space. */
const PLAYFIELD_COLUMNS = 160;
const PLAYFIELD_ROWS = 200;
const SPRITE_MARGIN_COLUMNS = 12;
const SPRITE_MARGIN_ROWS = 50;
/** Background regions are 12 columns wide (24 when widened) and 21 rows tall (42 when doubled). */
const REGION_COLUMNS = 12;
const WIDE_REGION_COLUMNS = 24;
const REGION_ROWS = 21;
const TALL_REGION_ROWS = 42;
/** Regions snap to multiples of 8 columns and to even rows before they are compared. */
const REGION_X_ALIGNMENT = 248;
const REGION_Y_ALIGNMENT = 254;
/** Flag bits of rendererFlags and rendererPhaseAndFlags. */
const RENDERER_ENABLED = 16;
const SPECIAL_TILE_COLORS = 16;
const TILE_LAYER_CELLS = 1024;
const EDGE_MASK_GLYPH = 255;
const EDGE_MASK_CELL = 1016;
const PLAYER_ORIGIN_CORRECTION = 6;

/** The tile and offset an actor's artwork owns in one cell of the background bands. */
export interface AssetTileOwner {
  savedOffset: number;
  savedOwner: number;
  owner: number;
  offset: number;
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
  dirty: number;
  dirtyLeft: number;
  dirtyRight: number;
  dirtyTop: number;
  dirtyBottom: number;
}
/** The top-left corner of one repaint region of the background. */
export interface BackgroundRegion {
  x: number;
  y: number;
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
  rendererResponseCount = 0;
  rendererResponsePhase = 0;
  rendererCombinedPhase = 0;
  sceneCallbackFlag = 0;
  rendererFlags = 0;
  rendererActiveRegions = 0;
  rendererDirtyRegions = 0;
  rendererControl = 0;
  rendererPhaseAndFlags = 0;
  ownerCells: AssetTileOwner[] = Array.from({ length: 26 }, () => ({
    savedOffset: 0,
    savedOwner: 0,
    owner: 0,
    offset: 0,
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
    dirty: 0,
    dirtyLeft: 0,
    dirtyRight: 0,
    dirtyTop: 0,
    dirtyBottom: 0,
  }));

  /** The player's slot (4) draws first, then the slots in order. */
  drawOrder: number[] = [4, 0, 1, 2, 3];
  regions: BackgroundRegion[] = Array.from({ length: 8 }, () => ({ x: 0, y: 0 }));

  /** Where each line is in the work buffers; replaced when a profile initialises its buffers. */
  palettes: number[] = Array.from({ length: 320 }, () => 0);
  tileColorModes: number[] = Array.from({ length: 40 }, () => 0);
  backgroundColor = 0;
  foregroundColorA = 0;
  foregroundColorB = 0;
  configurationCountdown = 0;
  bandBottom = 0;
  wideRegions = 0;
  paletteBackground = 0;
  paletteForegroundA = 0;
  paletteForegroundB = 0;
  tileLine = 0;
  firstTileColumn = 0;
  lastTileColumn = 0;
  /**
   * Where the next rectangle gets its background: freshly drawn from the tile planes (and then
   * remembered in the cache), or restored from the cache of the last tile draw.
   */
  backgroundSource: BackgroundSource = 'tiles';
  savedPhase = BYTE_MASK;
  baseHeight = 0;
  firstBandHeight = 0;
  secondBandHeight = 0;
  thirdBandHeight = 0;
  bandX = 0;
  firstBandX = 0;
  firstBandY = 0;
  framePulse = 0;
  copyBottom = 0;
  copyTop = 0;
  initialBandEnd = 0;
  firstBandEnd = 0;
  secondBandEnd = 0;
  thirdBandEnd = 0;
  restoredBandEnd = 0;
  firstTransitionEnd = 0;
  secondTransitionEnd = 0;
  colorRow = 0;
  tileRow = 0;
  rectangleWidth = 0;
  paletteRow = 0;
  derivedX: number[] = Array.from({ length: 16 }, () => 0);
  derivedMasks: number[] = Array.from({ length: 4 }, () => 0);
  constructor(readonly game: GameComponents) {}

  /** Clear what a new session must not inherit: the shake request, hit response and colours. */
  resetForNewSession(): void {
    this.rendererResponseCount = 0;
    this.rendererResponsePhase = 0;
    this.rendererCombinedPhase = 0;
    this.sceneCallbackFlag = 0;
    this.backgroundColor = 0;
    this.foregroundColorA = 0;
    this.foregroundColorB = 0;
    this.configurationCountdown = 0;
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

    if (street && this.backgroundSource === 'tiles' && this.clipBottom > 32) {
      const bottom = this.clipBottom;
      const top = Math.max(32, this.clipTop);

      // HUD and the live glyph-255 band finish on row 31.
      if (this.clipTop < 32) {
        this.clipBottom = 32;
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
    this.lastTileColumn = last;
    this.rectangleWidth = width;

    if (this.backgroundSource === 'tiles') {
      const palettes = first * 4;

      this.paletteRow = palettes;

      for (let cell = 0; cell < width; cell++) {
        const color = requiredAt(this.game.renderer.overlayTiles, row + first + cell);

        const at = (first + cell) * 4;

        this.palettes[at] = this.paletteBackground;
        this.palettes[at + 1] = this.paletteForegroundA;
        this.palettes[at + 2] = this.paletteForegroundB;
        const special = ((this.rendererPhaseAndFlags & SPECIAL_TILE_COLORS) >>> 1) & color;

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
    if (!(this.rendererFlags & RENDERER_ENABLED)) {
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
    this.setCurrentRectangle({
      left: this.game.renderer.flushBounds.left,
      right: this.game.renderer.flushBounds.right,
      top: this.game.renderer.flushBounds.top,
      bottom: this.game.renderer.flushBounds.bottom,
    });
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

    for (let order = 4; order >= 0; order--) {
      const entity = requiredAt(this.drawOrder, order);

      if (
        requiredAt(this.entityViews, entity).previousRole === EntityRole.Unused ||
        requiredAt(this.entityViews, entity).frame === 255
      ) {
        continue;
      }

      if (
        Math.max(0, requiredAt(this.entityViews, entity).left - 12) >= this.clipRight ||
        toByte(requiredAt(this.entityViews, entity).right - 12) <= this.clipLeft
      ) {
        continue;
      }

      if (
        toByte(requiredAt(this.entityViews, entity).top - 50) >= this.clipBottom ||
        toByte(requiredAt(this.entityViews, entity).bottom - 50) <= this.clipTop
      ) {
        continue;
      }

      const frame = requiredAt(this.game.entities.items, entity).renderedFrame;
      const rowCount =
        requiredAt(this.game.entities.items, entity).assetVariant === ArtworkVariant.Prop &&
        !(this.rendererControl & 1)
          ? 1
          : 2;

      this.game.spriteRenderer.paintSprite(
        requiredAt(sprites, frame),
        {
          x:
            requiredAt(this.entityViews, entity).right -
            this.game.geometry.frameDefinition(frame).drawn.width,
          y: requiredAt(this.entityViews, entity).top,
          mirrored: requiredAt(this.game.entities.items, entity).facing !== Facing.Right,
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

    if (this.game.renderer.flushBounds.right !== 0) {
      this.clipBottom = 32;
    }

    this.flushNonemptyRectangleWithinScreenWidth(buffers);
  }

  renderClippedEntityBackgroundRectangle(
    sprites: readonly IndexedBitmap[],
    buffers: VideoBuffers,
    entity: number,
  ): void {
    const top = Math.max(requiredAt(this.entityViews, entity).dirtyTop, this.copyTop);

    this.setCurrentRectangle({
      left: requiredAt(this.entityViews, entity).dirtyLeft,
      right: toByte(requiredAt(this.entityViews, entity).dirtyRight + (top < 32 ? 8 : 0)),
      top,
      bottom: Math.min(requiredAt(this.entityViews, entity).dirtyBottom, this.copyBottom),
    });
    this.backgroundSource = 'cache';
    this.composeEntitySpritesInCurrentRectangle(sprites, buffers);
    this.backgroundSource = 'tiles';
  }

  alignRendererRegionsAndCollectDirtyBits(): void {
    this.rendererDirtyRegions = 0;

    for (let region = 7; region >= 0; region--) {
      const mask = region < 4 ? requiredAt(RENDER_REGION_MASKS, region) : 0;
      const x = requiredAt(this.regions, region).x;

      if (x === 0 && !(this.rendererActiveRegions & mask)) {
        continue;
      }

      const place = requiredAt(this.regions, region);

      place.x = x & REGION_X_ALIGNMENT;
      place.y &= REGION_Y_ALIGNMENT;
      this.rendererDirtyRegions |= mask;
    }
  }

  scrollVideoWorkBufferRows(buffers: VideoBuffers): void {
    scrollStreetLines(buffers);

    this.game.renderer.flushBounds.left = 0;
    this.game.renderer.pendingBounds.left = 156;
    this.game.renderer.flushBounds.right = 160;
    this.game.renderer.pendingBounds.right = 160;
    this.game.renderer.flushBounds.top = 32;
    this.game.renderer.flushBounds.bottom = 200;
    this.game.renderer.pendingBounds.bottom = 200;
    this.game.renderer.pendingBounds.top = toByte(
      Math.min(32, this.game.renderer.pendingBounds.top),
    );
  }

  /** Expand the requested dirty region bits into their original bounding union. */
  collectDirtyRendererRegionBounds(requested: number): void {
    for (let region = 7; region >= 0; region--) {
      const mask = 1 << region;

      if (!(requested & this.rendererDirtyRegions & mask)) {
        continue;
      }

      const width = this.wideRegions & mask ? WIDE_REGION_COLUMNS : REGION_COLUMNS;
      const height = this.rendererControl & mask ? TALL_REGION_ROWS : REGION_ROWS;

      const y = requiredAt(this.regions, region).y;
      const bottom = toByte(y + height) - SPRITE_MARGIN_ROWS;

      if (bottom < 0) {
        continue;
      }

      const top = Math.max(0, y - SPRITE_MARGIN_ROWS);

      if (top >= PLAYFIELD_ROWS) {
        continue;
      }

      const x = requiredAt(this.regions, region).x | (this.rendererActiveRegions & mask ? 256 : 0);
      const left = (x >>> 1) - SPRITE_MARGIN_COLUMNS;

      if (left >= 0 && toByte(left) >= PLAYFIELD_COLUMNS) {
        continue;
      }

      const right = toByte(toByte(left) + width);

      this.clipLeft = Math.min(this.clipLeft, toByte(left));
      this.clipRight = Math.max(
        this.clipRight,
        right > PLAYFIELD_COLUMNS ? PLAYFIELD_COLUMNS : right,
      );
      this.clipTop = Math.min(this.clipTop, top);
      this.clipBottom = Math.max(this.clipBottom, Math.min(PLAYFIELD_ROWS, bottom));
    }
  }

  initializeAndCollectRegionBounds(requested: number): void {
    this.setCurrentRectangle({ left: 255, right: 0, top: 255, bottom: 0 });
    this.collectDirtyRendererRegionBounds(requested);
  }

  renderUnionOfRegionBounds(buffers: VideoBuffers, requested: number): void {
    this.initializeAndCollectRegionBounds(requested);
    this.renderAndFlushEnabledRectangle(buffers);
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
