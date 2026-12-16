/*
 * One frame of the scene, as it appears on screen.
 *
 * The game has moved already (`StreetRun.update`); drawing only reads it. The street's backdrop
 * scrolls with the camera, then the whole picture is composed (`compose.ts`): the HUD rows, the
 * street, and every entity's sprite over them. The shake of a hit response (`beginShake`, `endShake`)
 * moves the street down a few rows; when to shake, the noise and the pacing of the frame belong to
 * the frame loop (controller.ts).
 * `renderer.ts` keeps the state these steps share.
 */
import { PANEL_HEIGHT } from '../../ui/hud-layout.js';
import { composePicture } from './compose.js';
import { lineStart } from '../drawing.js';
import { type PictureLayers, scrollBackdrop } from './panorama.js';

import type { StreetCamera } from '../../world/street-camera.js';
import type { SceneRenderer } from './renderer.js';
import type { IndexedBitmap } from '../../../resources.js';

/** The rows the frame shake displaces. */
const SHAKE_ROWS = 4;

export interface SceneFrameEnvironment {
  present(): void;
}
/** What the scene frames read of the game: the renderer and whether the camera scrolled. */
interface SceneFramesContext {
  readonly camera: Pick<StreetCamera, 'takeScroll'>;
  readonly renderer: SceneRenderer;
}

/** Draws the scene: scrolls with the camera, composes the picture and shakes on a hit response. */
export class SceneFrames {
  /** The rows a shake pushed off the bottom of the picture. */
  private shaken = new Uint8Array(0);

  constructor(private readonly game: SceneFramesContext) {}

  /**
   * Shake the frame: the street's rows are shown shifted down. The sound follows, then `endShake`.
   * The rows pushed off the bottom are kept for it.
   */
  beginShake(picture: IndexedBitmap, environment: SceneFrameEnvironment): void {
    const street = lineStart(picture, PANEL_HEIGHT);
    const bottom = lineStart(picture, picture.height - SHAKE_ROWS);

    this.shaken = picture.pixels.slice(bottom);
    picture.pixels.copyWithin(street + lineStart(picture, SHAKE_ROWS), street, bottom);
    environment.present();
  }

  /** Put the street back where it was after the shake. */
  endShake(picture: IndexedBitmap): void {
    const street = lineStart(picture, PANEL_HEIGHT);

    picture.pixels.copyWithin(street, street + lineStart(picture, SHAKE_ROWS));
    picture.pixels.set(this.shaken, lineStart(picture, picture.height - SHAKE_ROWS));
  }

  /** Draws the scene as the game stands now. */
  draw(sprites: ReadonlyMap<string, IndexedBitmap>, layers: PictureLayers): void {
    this.followCameraScroll(layers);
    composePicture(this.game.renderer, sprites, layers);
  }

  /**
   * When the camera has moved right, scroll the street lines the picture is composed over (the
   * backdrop holds what the screen showed before the street, which scrolls with it). A wrap of the
   * camera column does not scroll.
   */
  private followCameraScroll(layers: PictureLayers): void {
    if (!this.game.camera.takeScroll()) {
      return;
    }

    scrollBackdrop(layers);
  }
}
