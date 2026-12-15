/*
 * The scene renderer's state: the tile planes (glyph, colour and edge-mask cells), the clip
 * rectangle a repaint works inside, each actor's drawn view, and the work, underlay and video
 * layers the tiles and sprites are painted into. A rectangle is first given a background, either
 * the street picture or tiles walked line by line (`raster/tile-lines.ts`), then copied to the
 * visible picture, optionally displaced down for a shake. `frame.ts` decides which rectangles to
 * repaint each update.
 */
import { Screen } from '../screen.js';
import { EDGE_MASK, TILE_PLANE_CELLS } from './edge-mask.js';
import { EDGE_MASK_ARTWORK_CELLS } from '../../entities/artwork-rules.js';
import { type DisplayProfile, Picture, SPECIAL_TILE_COLOR_BIT, TileGrid } from '../video-format.js';
import { copyPixels } from '../pixels.js';
import { paintStreetLine, paintStreetRectangle, type StreetEntry } from './panorama.js';
import { Facing } from '../../entities/motion-rules.js';
import { lineOffset, scrollStreetLines, type VideoBuffers } from '../video-buffers.js';
import { LOW_NIBBLE_MASK, requiredAt } from '../../encoding.js';
import { INITIAL_POSE } from '../../actors/sheets.js';
import type { EntityPool } from '../../entities/pool.js';
import type { StreetCamera } from '../../world/street-camera.js';
import type { CgaRenderer } from '../raster/cga.js';
import type { EgaRenderer } from '../raster/ega.js';
import type { SpriteRenderer } from '../sprites/renderer.js';
import type { IndexedBitmap } from '../../../resources.js';
import type { TileRectangle } from '../tiles.js';
import {
  type AssetTileOwner,
  type BackgroundSource,
  EMPTY_BOX,
  type EntityRenderView,
  EVEN_ROW_MASK,
  PAGE_UNITS,
  SPRITE_DRAW_ORDER,
  type TileCursor,
} from './view.js';

const TILE_SIDE = Screen.tileSize;

/**
 * A repaint that reaches into the HUD rows is widened by one tile (eight units) on its right, so
 * the live edge-mask glyph on the last HUD tile row is redrawn with it.
 */
export const HUD_REPAINT_EXTRA_UNITS = Screen.tileSize;

/** A camera step reveals four byte columns at the right edge. */
const REVEALED_COLUMNS = 4;

/** The entries of one tile's palette (`TileGrid.PaletteEntries` of them), in order. */
const PaletteSlot = { Background: 0, ForegroundA: 1, ForegroundB: 2, GlyphBit: 3 } as const;

/** The frames a boundary response holds off the next one for, once it has started the frame shake. */
const BOUNDARY_RESPONSE_SHAKE_COUNT = 10;

const PLAYER_ORIGIN_CORRECTION = 6;

/**
 * What the scene renderer draws with: the camera's scroll, the two profiles' tile and span code, the
 * entity table and geometry the sprite composition reads, and the sprite painter. The profile
 * renderers and the sprite painter are built after it (they hold it), so they arrive as getters.
 */
export interface SceneRendererParts {
  readonly camera: Pick<StreetCamera, 'viewportLeftPixels'>;
  readonly ega: Pick<EgaRenderer, 'renderEgaRectangleIntoWorkBuffer' | 'drawEgaSpans'>;
  readonly cga: Pick<CgaRenderer, 'renderCgaRectangleIntoWorkBuffer'>;
  readonly entities: Pick<EntityPool, 'items'>;
  readonly spriteRenderer: Pick<SpriteRenderer, 'paintSprite'>;
}

/** SceneRenderer owns the tile planes, repaint bookkeeping and the draw into the work layers. */
export class SceneRenderer {
  street: StreetEntry | undefined;
  /** Mutable tile planes are renderer state; bitmap images remain shared read-only artwork. */
  primaryTiles = new Uint8Array(TILE_PLANE_CELLS);
  overlayTiles = new Uint8Array(TILE_PLANE_CELLS);
  glyphs: readonly IndexedBitmap[] = [];

  readGlyphRow(glyph: number, row: number): number {
    if (glyph === EDGE_MASK.glyph) {
      return requiredAt(this.primaryTiles, EDGE_MASK.firstCell + row);
    }

    const image = requiredAt(this.glyphs, glyph);
    let mask = 0;

    for (let x = 0; x < TILE_SIDE; x++) {
      mask = (mask << 1) | requiredAt(image.pixels, row * TILE_SIDE + x);
    }

    return mask;
  }

  /** The whole playfield is pending until the first frame has been drawn. */
  pendingBounds = { ...Screen.bounds };
  flushBounds = { left: 0, right: 0, top: 0, bottom: 0 };
  profile: DisplayProfile | null = null;
  clipLeft = 0;
  clipRight = 0;
  clipTop = 0;
  clipBottom = 0;
  /**
   * Updates left of a requested hit response, which shakes the frame once and, while it lasts, lets
   * the street's hit draws be sampled; undefined when none is requested. A new
   * renderer starts with one requested, as the original's counter started at zero.
   */
  responseUpdates: number | undefined = 0;

  /** Whether a hit response is requested. */
  get responsePending(): boolean {
    return this.responseUpdates !== undefined;
  }

  requestResponse(updates: number): void {
    this.responseUpdates = updates;
  }

  clearResponse(): void {
    this.responseUpdates = undefined;
  }

  /** One update passes: a response with no updates left ends. */
  advanceResponse(): void {
    if (this.responseUpdates !== undefined) {
      this.responseUpdates = this.responseUpdates === 0 ? undefined : this.responseUpdates - 1;
    }
  }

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
  entityViews: EntityRenderView[] = Array.from({ length: SPRITE_DRAW_ORDER.length }, (_, slot) => ({
    originCorrection: slot === 0 ? PLAYER_ORIGIN_CORRECTION : 0,
    box: { ...EMPTY_BOX },
    previousRole: 0,
    previousProjectedX: 0,
    previousY: 0,
    previousFacing: Facing.Right,
    // The original's views start at frame 0, the first pose.
    pose: INITIAL_POSE,
    dirty: false,
    dirtyBox: { left: 0, right: 0, top: 0, bottom: 0 },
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
  /**
   * Where the next rectangle gets its background: freshly drawn from the tile planes (and then
   * remembered in the cache), or restored from the cache of the last tile draw.
   */
  backgroundSource: BackgroundSource = 'tiles';
  /** Whether the first artwork cell's owner lies beyond the first 256 units of the world. */
  firstBandPastPage = false;
  firstBandX = 0;
  /** The first artwork cell's owner x across both pages of the world (0 to 511). */
  get firstBandWorldX(): number {
    return this.firstBandX + (this.firstBandPastPage ? PAGE_UNITS : 0);
  }

  firstBandY = 0;
  framePulse = 0;
  copyBottom = 0;
  copyTop = 0;
  /**
   * Where the tile walk of the current rectangle stands: the tile and colour rows and line it is on,
   * its first column and width, and its palette row. A cached redraw reuses the palette row of the
   * last tile draw.
   */
  cursor: TileCursor = {
    tileLine: 0,
    tileRow: 0,
    colorRow: 0,
    firstTileColumn: 0,
    rectangleWidth: 0,
    paletteRow: 0,
  };

  constructor(readonly parts: SceneRendererParts) {}

  /**
   * Where the prop's anchor row lies. The first artwork cell's owner places it (firstBandX and
   * firstBandY); a placed or active anchor is aligned to an even row, as the original aligned its
   * first repaint region.
   */
  propAnchorY(): number {
    const placed = this.firstBandX !== 0 || this.firstBandPastPage;

    return placed ? this.firstBandY & EVEN_ROW_MASK : this.firstBandY;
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
      this.requestResponse(BOUNDARY_RESPONSE_SHAKE_COUNT);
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
    this.requestResponse(0);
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

  drawBackgroundRectangle(buffers: VideoBuffers): void {
    this.clipRight = Math.min(this.clipRight, TileGrid.Columns * TileGrid.SceneTileWidth);
    this.clipBottom = Math.min(this.clipBottom, TileGrid.Rows * TileGrid.TileHeight);

    if (this.clipLeft >= this.clipRight || this.clipTop >= this.clipBottom) {
      return;
    }

    const street = this.street;

    if (street && this.backgroundSource === 'tiles' && this.clipBottom > Screen.street.top) {
      const bottom = this.clipBottom;
      const top = Math.max(Screen.street.top, this.clipTop);

      // HUD and the live glyph-255 band finish on row 31.
      if (this.clipTop < Screen.street.top) {
        this.clipBottom = Screen.street.top;
        this.renderTileRectangle(buffers);
      }

      this.clipBottom = bottom;
      this.clipLeft = Math.floor(this.clipLeft / TileGrid.SceneTileWidth) * TileGrid.SceneTileWidth;
      this.clipRight =
        Math.ceil(this.clipRight / TileGrid.SceneTileWidth) * TileGrid.SceneTileWidth;
      paintStreetRectangle(street, this.parts.camera.viewportLeftPixels, buffers, {
        left: this.clipLeft * Screen.pixelsPerColumn,
        right: this.clipRight * Screen.pixelsPerColumn,
        top,
        bottom,
      });

      return;
    }

    this.renderTileRectangle(buffers);
  }

  private renderTileRectangle(buffers: VideoBuffers): void {
    const row = Math.floor(this.clipTop / TileGrid.TileHeight) * TileGrid.Columns;

    this.cursor.tileLine = this.clipTop % TileGrid.TileHeight;
    this.cursor.tileRow = row;

    this.cursor.colorRow = row;
    const first = Math.floor(this.clipLeft / TileGrid.SceneTileWidth);
    const last = Math.floor((this.clipRight - 1) / TileGrid.SceneTileWidth);
    const width = last - first + 1;

    this.clipLeft = first * TileGrid.SceneTileWidth;
    this.clipRight = Math.ceil(this.clipRight / TileGrid.SceneTileWidth) * TileGrid.SceneTileWidth;
    this.cursor.firstTileColumn = first;
    this.cursor.rectangleWidth = width;

    if (this.backgroundSource === 'tiles') {
      const palettes = first * TileGrid.PaletteEntries;

      this.cursor.paletteRow = palettes;

      for (let cell = 0; cell < width; cell++) {
        const color = requiredAt(this.overlayTiles, row + first + cell);

        const at = (first + cell) * TileGrid.PaletteEntries;

        const special = SPECIAL_TILE_COLOR_BIT & color;

        this.palettes[at + PaletteSlot.Background] = this.paletteBackground;
        this.palettes[at + PaletteSlot.ForegroundA] = this.paletteForegroundA;
        this.palettes[at + PaletteSlot.ForegroundB] = this.paletteForegroundB;
        this.palettes[at + PaletteSlot.GlyphBit] = (special ^ LOW_NIBBLE_MASK) & color;
        this.tileColorModes[first + cell] = special;
      }
    }

    if (buffers.kind === 'ega') {
      this.parts.ega.renderEgaRectangleIntoWorkBuffer(buffers);
    } else {
      this.parts.cga.renderCgaRectangleIntoWorkBuffer(buffers);
    }
  }

  /** Restore `count` pixels of a line of the work layer from the background: the street where there is one. */
  restoreBackgroundLine(buffers: VideoBuffers, line: number, left: number, count: number): void {
    if (this.street && line >= Screen.street.top) {
      paintStreetLine(
        this.street,
        this.parts.camera.viewportLeftPixels,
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

  repaintRectangle(buffers: VideoBuffers): void {
    if (!this.renderingEnabled) {
      return;
    }

    this.clipRight = Math.min(Screen.columns, this.clipRight);
    this.clipBottom = Math.min(Screen.height, this.clipBottom);

    if (this.clipLeft >= this.clipRight || this.clipTop >= this.clipBottom) {
      return;
    }

    const top = this.clipTop;

    this.drawBackgroundRectangle(buffers);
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

  scrollVideoWorkBufferRows(buffers: VideoBuffers): void {
    scrollStreetLines(buffers);

    // The whole street is shown again; the column the scroll revealed (the last four) is pending.
    this.flushBounds.left = 0;
    this.flushBounds.right = Screen.columns;
    this.flushBounds.top = Screen.street.top;
    this.flushBounds.bottom = Screen.height;
    this.pendingBounds.left = Screen.columns - REVEALED_COLUMNS;
    this.pendingBounds.right = Screen.columns;
    this.pendingBounds.top = Math.min(Screen.street.top, this.pendingBounds.top);
    this.pendingBounds.bottom = Screen.height;
  }

  /**
   * Copy the rectangle's work rows into the visible picture, optionally displaced down for
   * a shake. The rectangle covers whole eight-pixel columns; rows displaced off the bottom of the
   * picture are not shown.
   */
  copyVideoRectangle(buffers: VideoBuffers, verticalOffset: number): void {
    const firstTile = Math.floor(this.clipLeft / TileGrid.SceneTileWidth);
    const lastTileEnd = Math.ceil(this.clipRight / TileGrid.SceneTileWidth);
    const left = firstTile * TileGrid.PixelTileWidth;
    const width = (lastTileEnd - firstTile) * TileGrid.PixelTileWidth;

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
