/*
 * The scene renderer's state: the layers the picture is painted into and what is kept between
 * frames: the repaint box, the backdrop the street scrolls over, what each slot drew, and the
 * player's origin correction. The picture is composed whole each frame (`compose.ts`): the panel's
 * rows from its record, the street from its panorama, then the sprites.
 */
import { Screen } from '../screen.js';
import { HitResponse } from './hit-response.js';
import { EdgeMaskTiles } from './edge-mask.js';
import { TileGrid } from '../video-format.js';
import { Facing } from '../../entities/motion-rules.js';
import { paintStreetLine, type StreetEntry } from './panorama.js';
import { BackdropText } from '../../ui/backdrop-text.js';
import type { ScreenLabels } from '../../ui/screen-labels.js';
import { fillPixels } from '../pixels.js';
import { lineOffset, type VideoBuffers } from '../video-buffers.js';
import { RepaintBox, type TileRectangle } from './repaint-box.js';
import { HudShown } from '../../ui/hud-shown.js';
import { INITIAL_POSE } from '../../actors/sheets.js';
import type { EntityPool } from '../../entities/pool.js';
import type { StreetCamera } from '../../world/street-camera.js';
import type { SpriteRenderer } from '../sprites/renderer.js';
import type { IndexedBitmap } from '../../../resources.js';
import { EVEN_ROW_MASK, type PlayerOrigin, SPRITE_DRAW_ORDER, type SpriteMemory } from './view.js';

/** The player's origin correction before its first pose change. */
const PLAYER_ORIGIN_CORRECTION = 6;

/**
 * What the scene renderer draws with: the camera's scroll, the entity table the sprite composition
 * reads, and the sprite painter. The sprite painter is built after it (it holds it), so it arrives
 * as a getter.
 */
export interface SceneRendererParts {
  readonly camera: Pick<StreetCamera, 'viewportLeftUnits'>;
  readonly entities: Pick<EntityPool, 'items'>;
  readonly spriteRenderer: Pick<SpriteRenderer, 'paintSprite'>;
  /** What the live glyphs of the screen's text read. */
  readonly labels: ScreenLabels;
}

/** SceneRenderer owns the tile planes, invalidation and held cells, and the draw of a rectangle's background. */
export class SceneRenderer {
  street: StreetEntry | undefined;
  glyphs: readonly IndexedBitmap[] = [];

  /** What the status panel shows (see `HudShown`); rebuilt with the panel. */
  readonly hudShown = new HudShown();
  /** Rule repaint-box (see `repaint-box.ts`): the rectangle of what was asked to repaint, and what the gauge's cells show. */
  readonly repaintBox = new RepaintBox(this.hudShown);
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

  /** The text the screen shows, painted over the background each frame until the scene is cleared. */
  readonly backdrop: BackdropText;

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
  /** The tiles of the edge mask, and who held the prop. */
  readonly edgeMask = new EdgeMaskTiles();

  backgroundColor = 0;
  /** The first artwork cell's owner x across both pages of the world (0 to 511); 0 when it has none. */
  firstBandWorldX = 0;

  firstBandY = 0;
  /** The camera column (mod 256) the street was last scrolled to. */
  framePulse = 0;
  constructor(readonly parts: SceneRendererParts) {
    this.backdrop = new BackdropText(parts.labels);
  }

  /**
   * Where the prop's anchor row lies. The first artwork cell's owner places it (firstBandWorldX and
   * firstBandY); a placed or active anchor is aligned to an even row, as the original aligned its
   * first repaint region.
   */
  propAnchorY(): number {
    const placed = this.firstBandWorldX !== 0;

    return placed ? this.firstBandY & EVEN_ROW_MASK : this.firstBandY;
  }

  drawPropWithDoubledLines(): void {
    this.propDoubledLines = true;
  }

  drawPropWithSingleLines(): void {
    this.propDoubledLines = false;
  }

  /**
   * Draw the background of `area` (byte columns and lines) into the picture: the street's panorama
   * below the status panel, or where there is no street, and in the panel's rows, the plain
   * `background` colour. Columns are painted in whole tiles.
   */
  drawBackgroundRectangle(buffers: VideoBuffers, area: TileRectangle, background: number): void {
    const right = Math.min(area.right, TileGrid.Columns * TileGrid.SceneTileWidth);
    const bottom = Math.min(area.bottom, TileGrid.Rows * TileGrid.TileHeight);

    if (area.left >= right || area.top >= bottom) {
      return;
    }

    const first =
      Math.floor(area.left / TileGrid.SceneTileWidth) *
      TileGrid.SceneTileWidth *
      Screen.pixelsPerColumn;
    const last =
      Math.ceil(right / TileGrid.SceneTileWidth) * TileGrid.SceneTileWidth * Screen.pixelsPerColumn;

    for (let line = area.top; line < bottom; line++) {
      if (this.street && line >= Screen.street.top) {
        paintStreetLine(
          this.street,
          this.parts.camera.viewportLeftUnits,
          buffers,
          line,
          first,
          last,
        );
      } else {
        fillPixels(buffers.video, lineOffset(line) + first, last - first, background);
      }
    }
  }

  /** Fold a rectangle the tile writers asked to have redrawn into the repaint box. */
  invalidate(rectangle: TileRectangle): void {
    this.repaintBox.invalidate(rectangle);
  }

  /** The street has scrolled this frame: the box is replaced, and the sprites that rode with it are unchanged. */
  scrollInvalidation(): void {
    this.streetScrolled = true;
    this.repaintBox.scrolled();
  }

  /** Before the street scrolls, the box is shown if it stays inside the HUD rows. */
  repaintHudInvalidation(): void {
    this.repaintBox.repaintBeforeScroll(this.renderingEnabled);
  }

  /** The picture takes the planes of the cells inside the box. */
  refreshShownInk(): void {
    this.repaintBox.repaintAtFrameEnd();
  }
}
