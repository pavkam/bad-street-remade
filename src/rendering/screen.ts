// The screen: one picture and the layers drawn into it, back to front, through one camera. The model
// most 2D engines use: a layer has a scroll factor (0 stays put, 1 moves with the street) and says
// whether a shake moves it; the camera gives the street's scroll and the shake's offset.
import { type Bitmap, createPicture, PICTURE_SIZE } from './drawing.js';
import type { Panoramas } from './panorama.js';

/** How far a shake moves the layers that shake: this many lines down. */
export const SHAKE_ROWS = 4;

/** What one layer sees of the camera this frame. */
export interface View {
  /** How far the street has scrolled, in world units, times the layer's scroll factor. */
  readonly scrollUnits: number;
  /** How many lines a shake moves the layer down; 0 when it is still. */
  readonly shakeRows: number;
}

/**
 * One of the things the screen shows. It draws into the picture over the layers before it, from its
 * own values and the view alone: drawing it twice gives the same picture.
 */
export interface Layer {
  /** 0: fixed on the screen; 1: moves with the street. */
  readonly scrollFactor: number;
  /** Whether a shake moves it. */
  readonly shakes: boolean;
  draw(picture: Bitmap, view: View): void;
}

/** What the camera tells the screen: where the street is scrolled to. */
export interface ScreenCamera {
  readonly viewportLeftUnits: number;
}

/** Shared character, interface and sprite pictures in their visible pixel order. */
export interface GameArtwork {
  /** One 8 × 8 picture per font tile code. */
  glyphs: readonly Bitmap[];
  splash: Bitmap;
  title: Bitmap;
  /** Every pose's picture, by the pose's image name (`player/walk-wide`). */
  sprites: ReadonlyMap<string, Bitmap>;
  /** The status panel's bar pieces, by name (`HudPicture`). */
  hud: ReadonlyMap<string, Bitmap>;
  /** Every street picture, by its name (`assets/graphics/panoramas`). */
  panoramas: Panoramas;
}

/** The game's picture and its layers. */
export class Screen {
  /** The picture as it was last drawn. */
  readonly picture = createPicture(PICTURE_SIZE.width, PICTURE_SIZE.height);
  /** How far the camera is shaken down: 0, or `SHAKE_ROWS` while a shake is shown. */
  shakeRows = 0;

  /** `layers` go from the back to the front. */
  constructor(
    private readonly camera: ScreenCamera,
    private readonly layers: readonly Layer[],
  ) {}

  /** Draws every layer, whole and in order. */
  draw(): void {
    for (const layer of this.layers) {
      layer.draw(this.picture, {
        scrollUnits: layer.scrollFactor * this.camera.viewportLeftUnits,
        shakeRows: layer.shakes ? this.shakeRows : 0,
      });
    }
  }
}
