/*
 * One frame of the scene, as it appears on screen.
 *
 * Each update the camera advances and the street's underlay scrolls with it, then the whole picture
 * is composed (`compose.ts`): the HUD rows, the street, and every entity's sprite over them. The
 * shake of a hit response (`beginShake`, `endShake`) moves the street down a few rows; when to
 * shake, the noise and the pacing of the frame belong to the frame loop (controller.ts).
 * `renderer.ts` keeps the state these steps share.
 */
import { requiredAt, toByte } from '../../encoding.js';
import { PROP_ANCHOR_ABOVE_OWNER } from '../../world/playfield.js';
import { Screen } from '../screen.js';
import { composePicture } from './compose.js';
import { EDGE_MASK } from './edge-mask.js';
import { lineOffset, scrollStreetLines, type VideoBuffers } from '../video-buffers.js';

import type { BackgroundWorld } from './background.js';
import type { StreetCamera } from '../../world/street-camera.js';
import type { EntityMotion } from '../../entities/motion.js';
import type { EntityPool } from '../../entities/pool.js';
import type { StreetRoom } from '../../entities/street-room.js';
import type { SceneRenderer } from './renderer.js';
import type { IndexedBitmap } from '../../../resources.js';

/** The rows the frame shake displaces. */
const SHAKE_ROWS = 4;

export interface SceneFrameEnvironment {
  present(): void;
}
/** What the scene frames read of the game: the renderer, the entities and their motion, the camera and its background. */
export interface SceneFramesContext {
  readonly background: Pick<BackgroundWorld, 'advanceCamera'>;
  readonly camera: Pick<StreetCamera, 'worldColumn'>;
  readonly renderer: SceneRenderer;
  readonly entities: EntityPool;
  /** The street's room: the edge mask asks it who fills each spot. */
  readonly room: Pick<StreetRoom, 'holderOf'>;
  readonly motion: Pick<
    EntityMotion,
    | 'updateProjectedEntityPositions'
    | 'snapshotEntityGeometryAndFacing'
    | 'advanceEntityHorizontalMotionAndFacing'
  >;
}

/** Draws one update of the scene: scrolls with the camera, composes the picture and shakes on a hit response. */
export class SceneFrames {
  /** The rows a shake pushed off the bottom of the picture. */
  private shaken = new Uint8Array(0);

  constructor(private readonly game: SceneFramesContext) {}

  /**
   * Shake the frame: the street's rows are shown shifted down. The sound follows, then `endShake`.
   * The rows pushed off the bottom are kept for it.
   */
  beginShake(buffers: VideoBuffers, environment: SceneFrameEnvironment): void {
    const bottom = Screen.height - SHAKE_ROWS;

    this.shaken = buffers.video.slice(lineOffset(bottom), lineOffset(Screen.height));
    buffers.video.copyWithin(
      lineOffset(Screen.hud.bottom + SHAKE_ROWS),
      lineOffset(Screen.hud.bottom),
      lineOffset(bottom),
    );
    environment.present();
  }

  /** Put the street back where it was after the shake. */
  endShake(buffers: VideoBuffers): void {
    const bottom = Screen.height - SHAKE_ROWS;

    buffers.video.copyWithin(
      lineOffset(Screen.hud.bottom),
      lineOffset(Screen.hud.bottom + SHAKE_ROWS),
      lineOffset(Screen.height),
    );
    buffers.video.set(this.shaken, lineOffset(bottom));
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
    this.prepareEntitiesForRendering();

    // Glyph 255 reads these cells: the tiles of the first four artwork cells, then of cells 10 to 13.
    for (const [slot, tile] of renderer.edgeMask.tiles.entries()) {
      renderer.primaryTiles[EDGE_MASK.firstCell + slot] = tile;
    }
  }

  /** Brings the entities' positions, owner records and the prop's anchor up to date before drawing. */
  prepareEntitiesForRendering(): void {
    const { renderer, entities } = this.game;
    const changed = entities.actorsMovedSincePicture;

    if (changed) {
      this.game.motion.snapshotEntityGeometryAndFacing();
    }

    this.game.motion.advanceEntityHorizontalMotionAndFacing();

    if (changed) {
      renderer.edgeMask.prepare((spot) => this.game.room.holderOf(spot)?.slot);
      entities.actorsMovedSincePicture = false;
    }

    const firstOwner = renderer.edgeMask.propHolder;

    if (firstOwner !== undefined && requiredAt(entities.items, firstOwner).actionLockTicks === 0) {
      // The anchor lies one band above the owner's row (a byte, as the geometry pin records it).
      renderer.firstBandY = toByte(
        requiredAt(entities.items, firstOwner).seen.height - PROP_ANCHOR_ABOVE_OWNER,
      );
      renderer.firstBandWorldX = requiredAt(entities.items, firstOwner).x;
    } else {
      renderer.firstBandWorldX = 0;
    }

    this.game.motion.updateProjectedEntityPositions();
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
