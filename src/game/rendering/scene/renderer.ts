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
import type { ScreenLabels } from '../../ui/screen-labels.js';
import type { ScreenLine } from '../../ui/screen-text.js';
import type { SceneColor } from '../palette.js';
import type { TextPlace } from '../text-writer.js';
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
interface SceneRendererParts {
  readonly camera: Pick<StreetCamera, 'viewportLeftUnits'>;
  readonly entities: Pick<EntityPool, 'items'>;
  readonly spriteRenderer: Pick<SpriteRenderer, 'paintSprite'>;
  /** What the live glyphs of the screen's text read. */
  readonly labels: ScreenLabels;
}

/** A run of glyphs a screen shows: where it starts, which glyphs, and the colour they are drawn in. */
interface ShownText {
  readonly place: TextPlace;
  readonly tiles: readonly number[];
  readonly colour: SceneColor;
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

  /** Whether the scene draws at all; the session turns it on once the HUD template is built. */
  renderingEnabled = false;
  /** The tiles of the edge mask, and who held the prop. */
  readonly edgeMask = new EdgeMaskTiles();

  backgroundColor = 0;
  constructor(readonly parts: SceneRendererParts) {}

  /** Shows `lines` in `colour`, except a line that has its own; live values are read now. */
  showText(lines: readonly ScreenLine[], colour: SceneColor): void {
    for (const line of lines) {
      this.shownText.push({
        place: { column: line.column, row: line.row },
        tiles: line.glyphs.map((glyph) =>
          typeof glyph === 'number' ? glyph : glyph({ labels: this.parts.labels }),
        ),
        colour: line.colour ?? colour,
      });
    }
  }

  clearText(): void {
    this.shownText.length = 0;
  }
}
