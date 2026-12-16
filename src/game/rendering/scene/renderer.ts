/*
 * The scene renderer's state: what the picture is composed from each frame (`compose.ts`): the street,
 * the text a screen shows, the status panel's values and the player's origin correction. The picture itself is composed whole: the panel from its values, the
 * street from its panorama, then the sprites.
 */
import type { StreetEntry } from './panorama.js';
import type { ScreenLine } from '../../ui/screen-text.js';
import { HudShown } from '../../ui/hud-shown.js';
import { INITIAL_POSE } from '../../actors/sheets.js';
import type { EntityPool } from '../../entities/pool.js';
import type { StreetCamera } from '../../world/street-camera.js';
import type { IndexedBitmap } from '../../../resources.js';
import type { PlayerOrigin } from './view.js';

/** The player's origin correction before its first pose change. */
const PLAYER_ORIGIN_CORRECTION = 6;

/** A line a screen shows, in the colour it is drawn in. */
interface ShownText extends ScreenLine {
  readonly colour: number;
}

/** What the scene renderer draws from: the camera's scroll and the entities whose sprites it shows. */
interface SceneRendererParts {
  readonly camera: Pick<StreetCamera, 'viewportLeftUnits'>;
  readonly entities: Pick<EntityPool, 'items'>;
}

/** SceneRenderer holds what the scene keeps between frames: the street and the text a screen shows. */
export class SceneRenderer {
  street: StreetEntry | undefined;
  glyphs: readonly IndexedBitmap[] = [];

  /** What the status panel shows (see `HudShown`); rebuilt with the panel. */
  readonly hudShown = new HudShown();
  /**
   * The text a screen shows over its background, in the order it was shown: the scene paints it
   * every frame (`composePicture`) until `clearText` ends the screen.
   */
  readonly shownText: ShownText[] = [];

  /** The player's origin correction (see `PlayerOrigin`). */
  playerOrigin: PlayerOrigin = { pose: INITIAL_POSE, correction: PLAYER_ORIGIN_CORRECTION };
  backgroundColor = 0;
  constructor(readonly parts: SceneRendererParts) {}

  /** Shows `lines` in `colour`, except a line that has its own. */
  showText(lines: readonly ScreenLine[], colour: number): void {
    for (const line of lines) {
      this.shownText.push({ ...line, colour: line.colour ?? colour });
    }
  }

  clearText(): void {
    this.shownText.length = 0;
  }

  /** Begins a screen on `ground`: no street and no text. */
  beginScreen(ground: number): void {
    this.street = undefined;
    this.clearText();
    this.backgroundColor = ground;
  }
}
