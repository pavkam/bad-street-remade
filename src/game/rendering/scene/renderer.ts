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
import { BackdropText } from '../../ui/backdrop-text.js';
import type { ScreenLabels } from '../../ui/screen-labels.js';
import { HudShown } from '../../ui/hud-shown.js';
import { INITIAL_POSE } from '../../actors/sheets.js';
import type { EntityPool } from '../../entities/pool.js';
import type { StreetCamera } from '../../world/street-camera.js';
import type { SpriteRenderer } from '../sprites/renderer.js';
import type { IndexedBitmap } from '../../../resources.js';
import { type PlayerOrigin, SPRITE_DRAW_ORDER, type SpriteMemory } from './view.js';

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

/** SceneRenderer holds what the scene keeps between frames: the street, the backdrop text, the sprite memory and the hit response. */
export class SceneRenderer {
  street: StreetEntry | undefined;
  glyphs: readonly IndexedBitmap[] = [];

  /** What the status panel shows (see `HudShown`); rebuilt with the panel. */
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
  /** The tiles of the edge mask, and who held the prop. */
  readonly edgeMask = new EdgeMaskTiles();

  backgroundColor = 0;
  /** The camera column (mod 256) the street was last scrolled to. */
  framePulse = 0;
  constructor(readonly parts: SceneRendererParts) {
    this.backdrop = new BackdropText(parts.labels);
  }
}
