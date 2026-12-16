/*
 * The scene renderer's state: the layers the picture is painted into and what is kept between
 * frames: the repaint box, the backdrop the street scrolls over, what each slot drew, and the
 * player's origin correction. The picture is composed whole each frame (`compose.ts`): the panel's
 * rows from its record, the street from its panorama, then the sprites.
 */
import { HitResponse } from './hit-response.js';
import { EdgeMaskTiles } from './edge-mask.js';
import { Facing } from '../../entities/motion-rules.js';
import type { StreetEntry } from './panorama.js';
import type { ScreenLine } from '../../ui/screen-text.js';
import type { SceneColor } from '../palette.js';
import { HudShown } from '../../ui/hud-shown.js';
import { INITIAL_POSE } from '../../actors/sheets.js';
import type { EntityPool } from '../../entities/pool.js';
import type { StageDirector } from '../../world/stage.js';
import type { StreetCamera } from '../../world/street-camera.js';
import type { SpriteRenderer } from '../sprites/renderer.js';
import type { IndexedBitmap } from '../../../resources.js';
import { type PlayerOrigin, SPRITE_DRAW_ORDER, type SpriteMemory } from './view.js';

/** The colour slot the HUD rows, an empty scene and the stage, score and table screens use as background. */
export const SCENE_BACKGROUND_COLOR = 6;

/** The player's origin correction before its first pose change. */
const PLAYER_ORIGIN_CORRECTION = 6;

/** A line a screen shows, in the colour it is drawn in. */
interface ShownText extends ScreenLine {
  readonly colour: SceneColor;
}

/**
 * What the scene renderer draws with: the camera, the entity table the sprite composition reads, the
 * stage whose scroll gate a new screen releases, and the sprite painter. The painter and the stage
 * are built after it (they hold it), so they arrive as getters.
 */
interface SceneRendererParts {
  readonly camera: Pick<
    StreetCamera,
    'viewportLeftUnits' | 'stepUnits' | 'resetViewport' | 'requestedUnitsPerUpdate'
  >;
  readonly entities: Pick<EntityPool, 'items' | 'free' | 'allSlots'>;
  readonly stage: Pick<StageDirector, 'encounter'>;
  readonly spriteRenderer: Pick<SpriteRenderer, 'paintSprite'>;
}

/** SceneRenderer holds what the scene keeps between frames: the street, the backdrop text, the sprite memory and the hit response. */
export class SceneRenderer {
  street: StreetEntry | undefined;
  glyphs: readonly IndexedBitmap[] = [];

  /** What the status panel shows (see `HudShown`); rebuilt with the panel. */
  readonly hudShown = new HudShown();
  /** What each slot drew last frame (see `SpriteMemory`). */
  spriteMemory: SpriteMemory[] = Array.from({ length: SPRITE_DRAW_ORDER.length }, () => ({
    role: undefined,
    x: 0,
    y: 0,
    facing: Facing.Right,
    // The original's views start at frame 0, the first pose.
    pose: INITIAL_POSE,
    bottom: 0,
    hudLag: 0,
  }));

  /**
   * The text a screen shows over its background, in the order it was shown: the scene paints it
   * every frame (`composePicture`) until `clearText` ends the screen.
   */
  readonly shownText: ShownText[] = [];

  /** Whether the street scrolled since the last frame was composed. */
  streetScrolled = false;
  /** The player's origin correction (see `PlayerOrigin`). */
  playerOrigin: PlayerOrigin = { pose: INITIAL_POSE, correction: PLAYER_ORIGIN_CORRECTION };
  /** The frame shake the game requests, with the street-edge latch (see `HitResponse`). */
  readonly response = new HitResponse();

  /** The tiles of the edge mask, and who held the prop. */
  readonly edgeMask = new EdgeMaskTiles();

  backgroundColor = 0;
  constructor(readonly parts: SceneRendererParts) {}

  /** Shows `lines` in `colour`, except a line that has its own. */
  showText(lines: readonly ScreenLine[], colour: SceneColor): void {
    for (const line of lines) {
      this.shownText.push({ ...line, colour: line.colour ?? colour });
    }
  }

  clearText(): void {
    this.shownText.length = 0;
  }

  /**
   * Begins a screen on `ground`: no actors, no street, no text, the camera at rest at the street's
   * start and its scroll released. The status panel keeps what it shows.
   */
  beginScreen(ground: number): void {
    const { camera, entities, stage } = this.parts;

    this.street = undefined;
    this.edgeMask.forgetHolders();

    for (const entity of entities.allSlots()) {
      entities.free(entity);
    }

    this.clearText();
    camera.stepUnits = 0;
    camera.resetViewport();
    camera.requestedUnitsPerUpdate = 0;
    stage.encounter.resumeScrolling();
    this.backgroundColor = ground;
  }
}
