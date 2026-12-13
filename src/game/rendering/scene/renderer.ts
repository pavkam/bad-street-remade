import { RENDER_REGION_MASKS } from '../../../data/drawing-rules.js';
import { TileGrid } from '../video-format.js';
import { paintStreetRectangle, type StreetEntry } from './street-picture.js';
import { Facing } from '../../game-rules.js';
import type { VideoBuffers } from '../video-buffers.js';
import { BYTE_MASK, LOW_NIBBLE_MASK, requiredAt, WORD_MASK } from '../../encoding.js';
import type { GameComponents } from '../../components.js';
import type { IndexedBitmap } from '../../../resources.js';
import { drawCgaSpans } from '../raster/cga-spans.js';
import type { TileRectangle } from '../tiles.js';

const TILE_SIDE = 8;
const TILE_LAYER_CELLS = 1024;
const CITY_PATTERN_COUNT = 256;
const EDGE_MASK_TILE = CITY_PATTERN_COUNT - 1;
const EDGE_MASK_CELL = 1016;
const TILE_PAIR_COLORS = 4;

export type PatternBank = 'city' | 'glyphs';

/** SceneRenderer owns this subsystem's values and operations. */
/** Composite AssetTileOwner state; original encodings are decoded at the format boundary. */
export interface AssetTileOwner {
  savedOffset: number;
  savedOwner: number;
  owner: number;
  offset: number;
  tile: number;
}
/** Composite EntityRenderView state; original encodings are decoded at the format boundary. */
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
/** Composite BackgroundRegion state; original encodings are decoded at the format boundary. */
export interface BackgroundRegion {
  x: number;
  y: number;
}

export class SceneRenderer {
  street: StreetEntry | undefined;
  /** Mutable tile planes are renderer state; bitmap images remain shared read-only artwork. */
  primaryTiles = new Uint8Array(TILE_LAYER_CELLS);
  overlayTiles = new Uint8Array(TILE_LAYER_CELLS);
  tileImages: readonly IndexedBitmap[] = [];

  readTilePattern(offset: number, bank: PatternBank): number {
    const tile = Math.floor(offset / TILE_SIDE) + (bank === 'glyphs' ? CITY_PATTERN_COUNT : 0);

    // Tile 255 is the renderer's shared edge-mask cell, not a font glyph.
    if (bank === 'glyphs' && tile === CITY_PATTERN_COUNT + EDGE_MASK_TILE) {
      return requiredAt(this.primaryTiles, EDGE_MASK_CELL + (offset % TILE_SIDE));
    }

    const image = requiredAt(this.tileImages, tile);
    const row = offset % TILE_SIDE;
    let packed = 0;
    const stride = image.palette.length === 2 ? 1 : 2;
    const colors = image.palette.length === 2 ? 2 : TILE_PAIR_COLORS;

    for (let x = 0; x < TILE_SIDE; x += stride) {
      packed = packed * colors + requiredAt(image.pixels, row * TILE_SIDE + x);
    }

    return packed;
  }

  spriteActions: number[] = Array.from({ length: 8 }, () => 0);
  pendingBounds = { left: 0, right: 0, top: 0, bottom: 0 };
  flushBounds = { left: 0, right: 0, top: 0, bottom: 0 };
  videoMode = 0;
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
  rendererModeFlags = 0;
  rendererPhaseAndFlags = 0;
  ownerCells: AssetTileOwner[] = Array.from({ length: 26 }, () => ({
    savedOffset: 0,
    savedOwner: 0,
    owner: 0,
    offset: 0,
    tile: 0,
  }));

  entityViews: EntityRenderView[] = Array.from({ length: 5 }, () => ({
    originCorrection: 0,
    left: 0,
    right: 0,
    top: 0,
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

  drawOrder: number[] = Array.from({ length: 5 }, () => 0);
  regions: BackgroundRegion[] = Array.from({ length: 8 }, () => ({ x: 0, y: 0 }));

  rowAddresses: number[] = Array.from({ length: 200 }, () => 0);
  palettes: number[] = Array.from({ length: 320 }, () => 0);
  tileColorModes: number[] = Array.from({ length: 40 }, () => 0);
  sceneMode = 0;
  sceneParameter = 0;
  backgroundColor = 0;
  foregroundColorA = 0;
  foregroundColorB = 0;
  configurationCountdown = 0;
  bandBottom = 0;
  renderParameter = 0;
  regionParameter = 0;
  wideRegions = 0;
  overlayParameter = 0;
  paletteBackground = 0;
  paletteForegroundA = 0;
  paletteForegroundB = 0;
  paletteParameter = 0;
  regionCount = 0;
  tilePlane = 0;
  tilePlanePage = 0;
  tileLine = 0;
  firstTileColumn = 0;
  lastTileColumn = 0;
  regionWidth = 0;
  regionHeight = 0;
  requestedRegions = 0;
  currentRegionMask = 0;
  regionLeft = 0;
  regionRight = 0;
  regionTop = 0;
  regionBottom = 0;
  cacheMode = 0;
  leftByteOffset = 0;
  egaLeftByteOffset = 0;
  savedMode = 0;
  savedPhase = 0;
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
  tilePixels = 0;
  destinationRow = 0;
  rectangleWords = 0;
  tileBankEnd = 0;
  patternBank: PatternBank = 'glyphs';
  rectangleWidth = 0;
  paletteRow = 0;
  monoPalette = 0;
  derivedX: number[] = Array.from({ length: 16 }, () => 0);
  derivedMasks: number[] = Array.from({ length: 4 }, () => 0);
  spriteChoices: number[] = Array.from({ length: 8 }, () => 0);
  monoColors: number[] = Array.from({ length: 8 }, () => 0);
  defaultForegroundColor = 0;
  adapterParameterA = 0;
  adapterParameterB = 0;
  constructor(readonly game: GameComponents) {}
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

    if (street && this.cacheMode === 0 && this.clipBottom > 32) {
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
      paintStreetRectangle(
        street,
        this.game.camera.viewportLeftPixels,
        this.rowAddresses,
        buffers,
        {
          left: this.clipLeft * 2,
          right: this.clipRight * 2,
          top,
          bottom,
        },
      );

      return;
    }

    this.renderTileRectangle(buffers);
  }

  private renderTileRectangle(buffers: VideoBuffers): void {
    const row = Math.floor(this.clipTop / TileGrid.TileHeight) * TileGrid.Columns;

    this.patternBank = (this.rendererModeFlags & 14) === 4 ? 'glyphs' : 'city';
    this.tileLine = this.clipTop % 8;
    this.tileBankEnd = 1016;
    this.tileRow = row;
    const fourColor = Boolean(this.rendererFlags & 32);

    this.tilePixels = fourColor ? row * 8 : 0;
    this.colorRow = row;
    const first = Math.floor(this.clipLeft / TileGrid.SceneTileWidth);
    const last = Math.floor((this.clipRight - 1) / TileGrid.SceneTileWidth);
    const width = last - first + 1;

    this.clipLeft = first * TileGrid.SceneTileWidth;
    this.clipRight = Math.ceil(this.clipRight / TileGrid.SceneTileWidth) * TileGrid.SceneTileWidth;
    this.firstTileColumn = first;
    this.lastTileColumn = last;
    this.rectangleWidth = width;

    if (!(this.cacheMode & 1)) {
      const palettes = first * 4;

      this.paletteRow = palettes & 65535;

      for (let cell = 0; cell < width; cell++) {
        const color = requiredAt(this.game.renderer.overlayTiles, row + first + cell);

        this.game.renderer.palettes[first * 4 + cell * 4] = this.paletteBackground & 255;

        if (fourColor) {
          const tile = requiredAt(this.primaryTiles, this.tileRow + first + cell);

          this.game.renderer.palettes[1 + (first * 4 + cell * 4)] = (tile >>> 4) & 255;
          this.game.renderer.palettes[2 + (first * 4 + cell * 4)] = tile & LOW_NIBBLE_MASK & 255;
          this.game.renderer.palettes[3 + (first * 4 + cell * 4)] = color & 255;
        } else {
          this.game.renderer.palettes[1 + (first * 4 + cell * 4)] = this.paletteForegroundA & 255;
          this.game.renderer.palettes[2 + (first * 4 + cell * 4)] = this.paletteForegroundB & 255;
          const special = ((this.rendererPhaseAndFlags & 16) >>> 1) & color;

          this.tileColorModes[first + cell] = special & 255;
          this.game.renderer.palettes[3 + (first * 4 + cell * 4)] =
            (special ^ LOW_NIBBLE_MASK) & color & 255;
        }
      }
    }

    if (buffers.kind === 'ega') {
      this.game.ega.renderEgaRectangleIntoWorkBuffer(buffers);
    } else {
      this.game.cga.renderCgaRectangleIntoWorkBuffer(buffers);
    }
  }

  renderAndFlushEnabledRectangle(buffers: VideoBuffers): void {
    if (!(this.rendererFlags & 16)) {
      return;
    }

    this.clipRight = Math.min(160, this.clipRight) & 255;
    this.clipBottom = Math.min(200, this.clipBottom) & 255;

    if (this.clipLeft >= this.clipRight || this.clipTop >= this.clipBottom) {
      return;
    }

    const top = this.clipTop;

    this.prepareAndRenderTileRectangle(buffers);
    this.clipTop = top & 255;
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
    this.clipTop = top & 255;

    for (let order = 4; order >= 0; order--) {
      const entity = requiredAt(this.drawOrder, order);

      if (
        requiredAt(this.entityViews, entity).previousRole === 255 ||
        requiredAt(this.entityViews, entity).frame === 255
      ) {
        continue;
      }

      if (
        Math.max(0, requiredAt(this.entityViews, entity).left - 12) >= this.clipRight ||
        ((requiredAt(this.entityViews, entity).right - 12) & BYTE_MASK) <= this.clipLeft
      ) {
        continue;
      }

      if (
        ((requiredAt(this.entityViews, entity).top - 50) & BYTE_MASK) >= this.clipBottom ||
        ((requiredAt(this.entityViews, entity).bottom - 50) & BYTE_MASK) <= this.clipTop
      ) {
        continue;
      }

      const frame = requiredAt(this.game.entities.items, entity).renderedFrame;
      const rowCount =
        requiredAt(this.game.entities.items, entity).assetVariant === 9 &&
        !(this.rendererControl & 1)
          ? 1
          : 2;

      this.game.spriteRenderer.paintSprite(
        requiredAt(sprites, frame),
        {
          x:
            requiredAt(this.entityViews, entity).right -
            this.game.geometry.frameDefinition(frame).width,
          y: requiredAt(this.entityViews, entity).top,
          mirrored: requiredAt(this.game.entities.items, entity).facing !== Facing.Right,
          rowCount,
        },
        (spans, layout) => {
          if (buffers.kind === 'ega') {
            this.game.ega.drawEgaSpans(buffers.work, spans, layout);

            return;
          }

          drawCgaSpans(this.rowAddresses, buffers.work, spans, layout);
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
      right: (requiredAt(this.entityViews, entity).dirtyRight + (top < 32 ? 8 : 0)) & BYTE_MASK,
      top,
      bottom: Math.min(requiredAt(this.entityViews, entity).dirtyBottom, this.copyBottom),
    });
    this.cacheMode = 1;
    this.composeEntitySpritesInCurrentRectangle(sprites, buffers);
    this.cacheMode = 0;
  }

  alignRendererRegionsAndCollectDirtyBits(): void {
    this.rendererDirtyRegions = 0;

    for (let region = 7; region >= 0; region--) {
      const mask = region < 4 ? requiredAt(RENDER_REGION_MASKS, region) : 0;
      const x = requiredAt(this.regions, region).x;

      if (x === 0 && !(this.rendererActiveRegions & mask)) {
        continue;
      }

      requiredAt(this.regions, region).x = x & 248 & 255;
      requiredAt(this.regions, region).y = requiredAt(this.regions, region).y & 254 & 255;
      this.rendererDirtyRegions = (this.rendererDirtyRegions | mask) & 255;
    }
  }

  scrollVideoWorkBufferRowAddresses(buffers: VideoBuffers): void {
    if (buffers.kind === 'ega') {
      this.game.ega.scrollEgaWorkBufferRowAddresses(buffers);
    } else {
      for (let line = 32; line < 200; line++) {
        let offset = (requiredAt(this.rowAddresses, line) + 2) & WORD_MASK;

        if (offset > 0x3e80) {
          for (let byte = 0; byte < 78; byte++) {
            buffers.work[0xa00 + byte] = requiredAt(buffers.work, offset + byte);
            buffers.underlay[0xa00 + byte] = requiredAt(buffers.underlay, offset + byte);
          }

          offset = 0xa00;
        }

        this.rowAddresses[line] = offset & 65535;
      }
    }

    this.game.renderer.flushBounds.left = 0;
    this.game.renderer.pendingBounds.left = 156;
    this.game.renderer.flushBounds.right = 160;
    this.game.renderer.pendingBounds.right = 160;
    this.game.renderer.flushBounds.top = 32;
    this.game.renderer.flushBounds.bottom = 200;
    this.game.renderer.pendingBounds.bottom = 200;
    this.game.renderer.pendingBounds.top = Math.min(32, this.game.renderer.pendingBounds.top) & 255;
  }

  /** 8967: expand the requested dirty region bits into their original bounding union. */
  collectDirtyRendererRegionBounds(requested: number): void {
    this.requestedRegions = requested & 255;

    for (let region = 7; region >= 0; region--) {
      const mask = 1 << region;

      if (!(requested & this.rendererDirtyRegions & mask)) {
        continue;
      }

      this.currentRegionMask = mask & 255;
      const width = this.wideRegions & mask ? 24 : 12;
      const height = this.rendererControl & mask ? 42 : 21;

      this.regionWidth = width & 255;
      this.regionHeight = height & 255;
      const y = requiredAt(this.regions, region).y;
      const bottom = ((y + height) & BYTE_MASK) - 50;

      if (bottom < 0) {
        continue;
      }

      const top = Math.max(0, y - 50);

      if (top >= 200) {
        continue;
      }

      this.regionTop = top & 255;
      this.regionBottom = Math.min(200, bottom) & 255;
      const x = requiredAt(this.regions, region).x | (this.rendererActiveRegions & mask ? 256 : 0);
      const left = (x >>> 1) - 12;

      if (left >= 0 && (left & BYTE_MASK) >= 160) {
        continue;
      }

      const right = ((left & BYTE_MASK) + width) & BYTE_MASK;

      this.regionLeft = left & 255;
      this.regionRight = (right >= 161 ? 160 : right) & 255;
      this.clipLeft = Math.min(this.clipLeft, left & BYTE_MASK) & 255;
      this.clipRight = Math.max(this.clipRight, this.regionRight) & 255;
      this.clipTop = Math.min(this.clipTop, top) & 255;
      this.clipBottom = Math.max(this.clipBottom, Math.min(200, bottom)) & 255;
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

  copyVideoRectangle(buffers: VideoBuffers, offset: number): void {
    if (buffers.kind === 'ega') {
      this.game.ega.copyEgaRectangleToVideo(buffers, offset);
    } else {
      this.game.cga.copyCgaRectangleToVideo(buffers, offset);
    }
  }
}
