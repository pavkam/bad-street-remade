/*
 * The scene renderer's state: the tile planes (glyph, colour and edge-mask cells) and the work,
 * underlay and video layers the tiles and sprites are painted into. The picture is composed whole each frame (`compose.ts`): the HUD rows from the
 * tile planes, the street from its panorama, then the sprites. What is kept between frames is
 * named here: the invalidation union and the cells whose picture is held, the underlay the street
 * scrolls over, what each slot drew, and the player's origin correction.
 */
import { Screen } from '../screen.js';
import { HitResponse } from './hit-response.js';
import { EDGE_MASK, TILE_PLANE_CELLS } from './edge-mask.js';
import { EDGE_MASK_ARTWORK_CELLS } from '../../entities/artwork-rules.js';
import { SPECIAL_TILE_COLOR_BIT, TileGrid } from '../video-format.js';
import { Facing } from '../../entities/motion-rules.js';
import { paintStreetLine, type StreetEntry } from './panorama.js';
import type { VideoBuffers } from '../video-buffers.js';
import { LOW_NIBBLE_MASK, requiredAt } from '../../encoding.js';
import { SCENE_BACKGROUND_COLOR } from './setup.js';
import { heldCellList } from './held-cells.js';
import { HudShown } from '../../ui/hud-shown.js';
import { hudLayout } from '../../ui/hud-layout.js';
import { INITIAL_POSE } from '../../actors/sheets.js';
import type { EntityPool } from '../../entities/pool.js';
import type { StreetCamera } from '../../world/street-camera.js';
import { renderTileRectangleLines } from '../raster/tile-lines.js';
import type { SpriteRenderer } from '../sprites/renderer.js';
import type { IndexedBitmap } from '../../../resources.js';
import type { TileRectangle } from '../tiles.js';
import {
  type AssetTileOwner,
  EMPTY_BOX,
  EVEN_ROW_MASK,
  PAGE_UNITS,
  type PlayerOrigin,
  SPRITE_DRAW_ORDER,
  type SpriteMemory,
  type TileCursor,
} from './view.js';

const TILE_SIDE = Screen.tileSize;

/** A camera step reveals four byte columns at the right edge. */
const REVEALED_COLUMNS = 4;

/** The entries of one tile's palette (`TileGrid.PaletteEntries` of them), in order. */
const PaletteSlot = { Background: 0, ForegroundA: 1, ForegroundB: 2, GlyphBit: 3 } as const;

/** The player's origin correction before its first pose change. */
const PLAYER_ORIGIN_CORRECTION = 6;
/** The scene's own palette: the HUD rows, an empty scene and the stage cards draw with it. */
const SCENE_FOREGROUND_A_COLOR = 1;
const SCENE_FOREGROUND_B_COLOR = 0;

/**
 * What the scene renderer draws with: the camera's scroll, the entity table the sprite composition
 * reads, and the sprite painter. The sprite painter is built after it (it holds it), so it arrives
 * as a getter.
 */
export interface SceneRendererParts {
  readonly camera: Pick<StreetCamera, 'viewportLeftUnits'>;
  readonly entities: Pick<EntityPool, 'items'>;
  readonly spriteRenderer: Pick<SpriteRenderer, 'paintSprite'>;
}

/** SceneRenderer owns the tile planes, invalidation and held cells, and the draw of a rectangle's background. */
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

  /**
   * The union of every rectangle invalidated since the last frame (all of it until the first frame
   * has been drawn). The picture shows the planes of the cells inside it (rule stale-gauge-ink).
   */
  invalidated: TileRectangle = { ...Screen.bounds };
  /** Rule picture-holds-cells (see `held-cells.ts`): the cells whose picture is kept and what they show. */
  readonly heldCells = heldCellList();
  private readonly heldMask = new Uint8Array(TILE_PLANE_CELLS);
  private readonly heldGlyphs = new Uint8Array(TILE_PLANE_CELLS);
  private readonly heldInks = new Uint8Array(TILE_PLANE_CELLS);
  /** What the status panel shows of the clock (see `HudShown`); rebuilt with the panel. */
  readonly hudShown = new HudShown();
  /** What each slot drew last frame (see `SpriteMemory`). */
  spriteMemory: SpriteMemory[] = Array.from({ length: SPRITE_DRAW_ORDER.length }, () => ({
    role: undefined,
    column: 0,
    row: 0,
    facing: Facing.Right,
    // The original's views start at frame 0, the first pose.
    pose: INITIAL_POSE,
    bottom: 0,
    hudLag: 0,
  }));

  /** Whether the street scrolled since the last frame was composed. */
  streetScrolled = false;
  /** The player's origin correction (see `PlayerOrigin`). */
  playerOrigin: PlayerOrigin = { pose: INITIAL_POSE, correction: PLAYER_ORIGIN_CORRECTION };
  /** The frame shake the game requests, with the street-edge latch (see `HitResponse`). */
  readonly response = new HitResponse();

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

  /** Where each line is in the work buffers; replaced when the buffers are initialised. */
  palettes: number[] = Array.from({ length: TileGrid.Columns * TileGrid.PaletteEntries }, () => 0);
  tileColorModes: number[] = Array.from({ length: TileGrid.Columns }, () => 0);
  backgroundColor = 0;
  foregroundColorA = 0;
  foregroundColorB = 0;
  paletteBackground = 0;
  paletteForegroundA = 0;
  paletteForegroundB = 0;
  /** Whether the first artwork cell's owner lies beyond the first 256 units of the world. */
  firstBandPastPage = false;
  firstBandX = 0;
  /** The first artwork cell's owner x across both pages of the world (0 to 511). */
  get firstBandWorldX(): number {
    return this.firstBandX + (this.firstBandPastPage ? PAGE_UNITS : 0);
  }

  firstBandY = 0;
  /** The camera column (mod 256) the street was last scrolled to. */
  framePulse = 0;
  /**
   * Where the tile walk of the current rectangle stands: the tile and colour rows and line it is on,
   * its first column and width, and its palette row.
   */
  cursor: TileCursor = {
    tileLine: 0,
    tileRow: 0,
    colorRow: 0,
    firstTileColumn: 0,
    rectangleWidth: 0,
    paletteRow: 0,
  };

  constructor(readonly parts: SceneRendererParts) {
    for (const cell of this.heldCells) {
      this.heldMask[cell] = 1;
    }
  }

  /**
   * Where the prop's anchor row lies. The first artwork cell's owner places it (firstBandX and
   * firstBandY); a placed or active anchor is aligned to an even row, as the original aligned its
   * first repaint region.
   */
  propAnchorY(): number {
    const placed = this.firstBandX !== 0 || this.firstBandPastPage;

    return placed ? this.firstBandY & EVEN_ROW_MASK : this.firstBandY;
  }

  drawPropWithDoubledLines(): void {
    this.propDoubledLines = true;
  }

  drawPropWithSingleLines(): void {
    this.propDoubledLines = false;
  }

  /** Draw the background of `area` (byte columns and rows) into the picture: tiles above the street, the panorama in it. */
  drawBackgroundRectangle(buffers: VideoBuffers, area: TileRectangle): void {
    const right = Math.min(area.right, TileGrid.Columns * TileGrid.SceneTileWidth);
    const bottom = Math.min(area.bottom, TileGrid.Rows * TileGrid.TileHeight);

    if (area.left >= right || area.top >= bottom) {
      return;
    }

    const street = this.street;

    if (street && bottom > Screen.street.top) {
      // HUD and the live glyph-255 band finish on row 31.
      if (area.top < Screen.street.top) {
        this.renderTileRectangle(buffers, { ...area, right, bottom: Screen.street.top });
      }

      const left = Math.floor(area.left / TileGrid.SceneTileWidth) * TileGrid.SceneTileWidth;
      const tileRight = Math.ceil(right / TileGrid.SceneTileWidth) * TileGrid.SceneTileWidth;

      for (let line = Math.max(Screen.street.top, area.top); line < bottom; line++) {
        paintStreetLine(
          street,
          this.parts.camera.viewportLeftUnits,
          buffers,
          line,
          left * Screen.pixelsPerColumn,
          tileRight * Screen.pixelsPerColumn,
        );
      }

      return;
    }

    this.renderTileRectangle(buffers, { ...area, right, bottom });
  }

  private renderTileRectangle(buffers: VideoBuffers, area: TileRectangle): void {
    const row = Math.floor(area.top / TileGrid.TileHeight) * TileGrid.Columns;

    this.cursor.tileLine = area.top % TileGrid.TileHeight;
    this.cursor.tileRow = row;

    this.cursor.colorRow = row;
    const first = Math.floor(area.left / TileGrid.SceneTileWidth);
    const last = Math.floor((area.right - 1) / TileGrid.SceneTileWidth);
    const width = last - first + 1;
    const tiles = {
      left: first * TileGrid.SceneTileWidth,
      right: Math.ceil(area.right / TileGrid.SceneTileWidth) * TileGrid.SceneTileWidth,
      top: area.top,
      bottom: area.bottom,
    };

    this.cursor.firstTileColumn = first;
    this.cursor.rectangleWidth = width;

    const palettes = first * TileGrid.PaletteEntries;

    this.cursor.paletteRow = palettes;

    for (let cell = 0; cell < width; cell++) {
      const color = this.inkOf(row + first + cell);
      const at = (first + cell) * TileGrid.PaletteEntries;
      const special = SPECIAL_TILE_COLOR_BIT & color;

      this.palettes[at + PaletteSlot.Background] = this.paletteBackground;
      this.palettes[at + PaletteSlot.ForegroundA] = this.paletteForegroundA;
      this.palettes[at + PaletteSlot.ForegroundB] = this.paletteForegroundB;
      this.palettes[at + PaletteSlot.GlyphBit] = (special ^ LOW_NIBBLE_MASK) & color;
      this.tileColorModes[first + cell] = special;
    }

    renderTileRectangleLines(this, buffers, tiles);
  }

  /** Fold a rectangle the tile writers asked to have redrawn into the invalidation union. */
  invalidate(rectangle: TileRectangle): void {
    const union = this.invalidated;

    union.left = Math.min(union.left, rectangle.left);
    union.right = Math.max(union.right, rectangle.right);
    union.top = Math.min(union.top, rectangle.top);
    union.bottom = Math.max(union.bottom, rectangle.bottom);
  }

  /** The glyph the picture shows for a tile cell: what the plane holds, except for the held cells. */
  glyphOf(cell: number): number {
    const clockDigit = cell - hudLayout.timer.at;

    return (
      this.hudShown.heldGlyph(clockDigit) ??
      (requiredAt(this.heldMask, cell)
        ? requiredAt(this.heldGlyphs, cell)
        : requiredAt(this.primaryTiles, cell))
    );
  }

  /** A stage entry begins: the clock's cells keep showing what they show until the street has scrolled in. */
  holdClockPicture(): void {
    const { at, digits } = hudLayout.timer;

    this.hudShown.holdPicture(
      Array.from({ length: digits }, (_, digit) => this.glyphOf(at + digit)),
      Array.from({ length: digits }, (_, digit) => this.inkOf(at + digit)),
    );
  }

  /** The street has scrolled in: the clock's cells show the planes again. */
  releaseClockPicture(): void {
    this.hudShown.releasePicture();
  }

  /** The ink the picture shows for a tile cell: what the plane holds, except for the held cells. */
  inkOf(cell: number): number {
    return (
      this.hudShown.heldInk(cell - hudLayout.timer.at) ??
      (requiredAt(this.heldMask, cell)
        ? requiredAt(this.heldInks, cell)
        : requiredAt(this.overlayTiles, cell))
    );
  }

  /**
   * Before the street scrolls, an invalidation that stays inside the HUD rows is shown (not while
   * rendering is off) and cleared.
   */
  repaintHudInvalidation(): void {
    const union = this.invalidated;

    if (union.top < Screen.hud.bottom && union.bottom <= Screen.hud.bottom) {
      if (this.renderingEnabled) {
        this.showPlanesInUnion();
      }

      Object.assign(union, EMPTY_BOX);
    }
  }

  /** The picture takes the planes of the cells inside the invalidation union, which is then empty. */
  refreshShownInk(): void {
    this.showPlanesInUnion();
    Object.assign(this.invalidated, EMPTY_BOX);
  }

  private showPlanesInUnion(): void {
    const union = this.invalidated;
    const lastRow = Math.floor((Math.min(union.bottom, Screen.height) - 1) / TileGrid.TileHeight);
    const firstRow = Math.floor(union.top / TileGrid.TileHeight);
    const firstColumn = Math.floor(union.left / TileGrid.SceneTileWidth);
    const lastColumn = Math.floor(
      (Math.min(union.right, Screen.columns) - 1) / TileGrid.SceneTileWidth,
    );

    for (const cell of this.heldCells) {
      const row = Math.floor(cell / TileGrid.Columns);
      const column = cell % TileGrid.Columns;

      if (row >= firstRow && row <= lastRow && column >= firstColumn && column <= lastColumn) {
        this.heldGlyphs[cell] = requiredAt(this.primaryTiles, cell);
        this.heldInks[cell] = requiredAt(this.overlayTiles, cell);
      }
    }
  }

  /**
   * The street has scrolled: its whole height is shown again, and the column the scroll revealed
   * (the last four) is what is left to repaint. This replaces the invalidation union's columns, so
   * what was invalidated elsewhere in the HUD rows that frame is not repainted (rule
   * scroll-drops-invalidation, seen at the stage start where the clock's digits keep their old
   * picture).
   */
  scrollInvalidation(): void {
    const union = this.invalidated;

    this.streetScrolled = true;
    union.left = Screen.columns - REVEALED_COLUMNS;
    union.right = Screen.columns;
    union.top = Math.min(Screen.street.top, union.top);
    union.bottom = Screen.height;
  }

  useScenePalette(): void {
    this.paletteBackground = SCENE_BACKGROUND_COLOR;
    this.paletteForegroundA = SCENE_FOREGROUND_A_COLOR;
    this.paletteForegroundB = SCENE_FOREGROUND_B_COLOR;
  }

  useStagePalette(): void {
    this.paletteBackground = this.backgroundColor;
    this.paletteForegroundA = this.foregroundColorA;
    this.paletteForegroundB = this.foregroundColorB;
  }
}
