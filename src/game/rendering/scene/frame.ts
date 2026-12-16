/*
 * One frame of the scene, as it appears on screen.
 *
 * Each update the camera advances and the street's underlay scrolls with it, then the whole picture
 * is composed (`compose.ts`): the HUD rows, the street, and every entity's sprite over them. The
 * shake of a hit response (`beginShake`, `endShake`) moves the street down a few rows; when to
 * shake, the noise and the pacing of the frame belong to the frame loop (controller.ts).
 * `renderer.ts` keeps the state these steps share.
 */
import { Screen } from '../screen.js';
import { composePicture } from './compose.js';
import { EDGE_MASK } from './edge-mask.js';
import { toByte } from '../../encoding.js';
import { scrollStreetLines, type VideoBuffers } from '../video-buffers.js';

import type { BackgroundWorld } from '../../world/background.js';
import type { StreetCamera } from '../../world/street-camera.js';
import type { RenderPreparation } from './render-preparation.js';
import type { SceneRenderer } from './renderer.js';
import type { IndexedBitmap } from '../../../resources.js';

/** The rows the frame shake displaces. */
const SHAKE_ROWS = 4;

export interface SceneFrameEnvironment {
  present(): void;
}
/** What the scene frames read of the game: the renderer, the render preparation, the camera and its background. */
export interface SceneFramesContext {
  readonly background: Pick<BackgroundWorld, 'advanceCamera'>;
  readonly camera: Pick<StreetCamera, 'worldColumn'>;
  readonly renderer: SceneRenderer;
  readonly renderPreparation: Pick<RenderPreparation, 'prepareEntitiesForRendering'>;
}

/** Draws one update of the scene: scrolls with the camera, composes the picture and shakes on a hit response. */
export class SceneFrames {
  constructor(private readonly game: SceneFramesContext) {}

  /** Shake the frame: the street's rows are drawn shifted and shown. The sound follows, then `endShake`. */
  beginShake(buffers: VideoBuffers, environment: SceneFrameEnvironment): void {
    const { renderer } = this.game;

    renderer.copyVideoRectangle(
      buffers,
      {
        left: 0,
        right: Screen.columns,
        top: Screen.hud.bottom,
        bottom: toByte(Screen.height - SHAKE_ROWS),
      },
      SHAKE_ROWS,
    );
    environment.present();
  }

  /** Put the street back where it was after the shake. */
  endShake(buffers: VideoBuffers): void {
    const { renderer } = this.game;

    renderer.copyVideoRectangle(
      buffers,
      { left: 0, right: Screen.columns, top: Screen.hud.bottom, bottom: Screen.height },
      0,
    );
  }

  /**
   * One update of the scene: the camera advances, the entity render geometry is derived, and the
   * scene publishes the eight plane bytes the HUD's last tile row reads as its edge mask. The HUD
   * rows are drawn with the scene's own palette.
   */
  private updateScene(): void {
    const { renderer } = this.game;

    this.game.background.advanceCamera();
    renderer.useScenePalette();
    this.game.renderPreparation.prepareEntitiesForRendering();

    // Glyph 255 reads these cells: the tiles of the first four artwork cells, then of cells 10 to 13.
    for (const [slot, record] of renderer.ownerCells.entries()) {
      renderer.primaryTiles[EDGE_MASK.firstCell + slot] = record.tile;
    }
  }

  renderEntityScene(sprites: ReadonlyMap<string, IndexedBitmap>, buffers: VideoBuffers): void {
    const { renderer } = this.game;

    this.updateScene();
    renderer.repaintHudInvalidation();
    this.followCameraScroll(buffers);
    composePicture(renderer, sprites, buffers);
  }

  /**
   * When the camera has moved right, scroll the street lines the picture is composed over (the
   * underlay holds what the screen showed before the street, which scrolls with it). A wrap of the
   * camera column does not scroll.
   */
  private followCameraScroll(buffers: VideoBuffers): void {
    const { renderer } = this.game;
    const column = this.game.camera.worldColumn;
    const previous = renderer.framePulse;

    if (column === previous) {
      return;
    }

    renderer.framePulse = column;

    if (column < previous) {
      return;
    }

    scrollStreetLines(buffers);
    renderer.scrollInvalidation();
  }
}
