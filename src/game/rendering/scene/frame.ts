/*
 * One frame of the scene, as it appears on screen.
 *
 * The picture has two bands: the HUD rows at the top (score, lives, stamina, timer) and the street
 * below them. Each update the street scrolls with the camera, then every actor's drawn state (its
 * column, row, facing and frame) is compared with what was drawn last time. An actor that changed
 * gets a repaint box around its old and new pictures, and boxes that touch merge. Each band is then
 * repainted: the background for the box comes from the cache or the tiles, the sprites are drawn
 * over it back to front, and the box is copied to the visible picture. A boundary response shakes
 * the street down a few rows for one frame with a noise burst. The frame ends by waiting for the
 * game clock. `renderer.ts` keeps the state these steps share; `sprite-composition.ts` draws the
 * sprites of one rectangle.
 */
import { Screen } from '../screen.js';
import { toPixels } from '../../world/projection.js';
import { EDGE_MASK } from './edge-mask.js';
import { ArtworkVariant } from '../../entities/artwork-rules.js';
import { ENTITY_CAPACITY, EntityRole, isUnusedEntityRole } from '../../entities/entity-slots.js';
import { Facing } from '../../entities/motion-rules.js';
import { composeEntitySprites, repaintEntityFromCache } from './sprite-composition.js';
import {
  EMPTY_BOX,
  type EntityRenderView,
  EVEN_ROW_MASK,
  SPRITE_DRAW_ORDER,
  SPRITE_MARGIN_COLUMNS,
  SPRITE_MARGIN_ROWS,
} from './view.js';

import type { TileRectangle } from '../tiles.js';
import { requiredAt, toByte } from '../../encoding.js';
import { SCENE_BACKGROUND_COLOR } from './setup.js';

import type { ScorePlayer } from '../../audio/score-player.js';
import type { GameTiming } from '../../clock.js';
import { UNINITIALIZED_POSE_GEOMETRY } from '../../actors/sheets.js';
import {
  type Entity,
  type EntityPool,
  heldArtwork,
  LANE_BAND_HEIGHT,
} from '../../entities/pool.js';
import type { PlayerSession } from '../../session/players.js';
import type { BackgroundWorld } from '../../world/background.js';
import type { StreetCamera } from '../../world/street-camera.js';
import type { RenderPreparation } from './render-preparation.js';
import type { SceneRenderer } from './renderer.js';
import type { IndexedBitmap } from '../../../resources.js';
import type { VideoBuffers } from '../video-buffers.js';
import { type GameClock, waitTimerTickChanges } from '../../clock.js';

/** The rows the frame shake displaces. */
const SHAKE_ROWS = 4;
/** A camera step moves the scene by four byte columns. */
const SCROLL_COLUMNS = 4;
/** The scene advances three updates per paced frame. */
const UPDATES_PER_FRAME = 3;
/** Palette entries the scene starts each update with (background, then the two foregrounds). */
const SCENE_FOREGROUND_A_COLOR = 1;
const SCENE_FOREGROUND_B_COLOR = 0;

/** An entity x of eight scene units is four byte columns of the playfield. */
const SCENE_UNITS_PER_COLUMN = 8;
const COLUMN_UNITS = 4;

/** The entity-view column of a world x: four-unit byte columns, counted across both pages. */
function viewColumn(worldX: number): number {
  return Math.floor(worldX / SCENE_UNITS_PER_COLUMN) * COLUMN_UNITS;
}

/** The camera column is a byte: the street's scroll position repeats every 256 columns. */
const CAMERA_COLUMN_PERIOD = 256;
/**
 * The player's pose 12 sets its origin correction to 8 instead of its frame number (the other
 * frames use the frame number itself).
 */
const PLAYER_POSE_WITH_OWN_ORIGIN = 12;
const PLAYER_POSE_ORIGIN_CORRECTION = 8;

/** The last entity slot is the street prop, which is placed from a background region. */
const PROP_SLOT = 4;

/** What a view remembers of the entity it last drew. */
type DrawnState = Pick<
  EntityRenderView,
  'pose' | 'previousFacing' | 'previousProjectedX' | 'previousRole' | 'previousY'
>;

/** Store the given fields in the view; true when any of them differed. */
function storeDrawnState(view: EntityRenderView, next: Partial<DrawnState>): boolean {
  let changed = false;

  for (const field of Object.keys(next) as (keyof DrawnState)[]) {
    if (view[field] !== next[field]) {
      Object.assign(view, { [field]: next[field] });
      changed = true;
    }
  }

  return changed;
}

/** Grow `box` to cover `other` too. */
function includeBox(box: TileRectangle, other: TileRectangle): void {
  box.left = Math.min(box.left, other.left);
  box.top = Math.min(box.top, other.top);
  box.right = Math.max(box.right, other.right);
  box.bottom = Math.max(box.bottom, other.bottom);
}

/** Two repaint boxes overlap, or touch on the left or top edge, as the original compared them. */
function dirtyBoxesTouch(first: EntityRenderView, second: EntityRenderView): boolean {
  return !(
    first.dirtyBox.left >= second.dirtyBox.right ||
    second.dirtyBox.left > first.dirtyBox.right ||
    first.dirtyBox.top >= second.dirtyBox.bottom ||
    second.dirtyBox.top > first.dirtyBox.bottom
  );
}

export interface SceneFrameEnvironment {
  clock: GameClock;
  playNoise(): Promise<void>;
  present(): void;
}
/** What the scene frames read of the game: the renderer, the render preparation, the timing and the session's stage clock, the camera and its background, the geometry and the sound switch. */
export interface SceneFramesContext {
  readonly audio: Pick<ScorePlayer, 'soundEnabled'>;
  readonly background: Pick<BackgroundWorld, 'advanceCamera'>;
  readonly camera: Pick<StreetCamera, 'worldColumn'>;
  readonly entities: Pick<EntityPool, 'items'>;
  readonly renderer: SceneRenderer;
  readonly renderPreparation: Pick<RenderPreparation, 'prepareEntitiesForRendering'>;
  readonly session: Pick<PlayerSession, 'stageTimerTickCountdown'>;
  readonly timing: Pick<GameTiming, 'waitCountdown' | 'paceGameFrame'>;
}

/** Draws one update of the scene: finds which entity views changed, repaints their boxes, scrolls with the camera, shakes on a boundary response and paces the frame. */
export class SceneFrames {
  constructor(private readonly game: SceneFramesContext) {}
  resetDirtyRectangleToEmpty(bounds: TileRectangle): void {
    Object.assign(bounds, EMPTY_BOX);
  }

  includeCurrentRectangleInBounds(bounds: TileRectangle): void {
    const clip = this.game.renderer;

    bounds.left = Math.min(bounds.left, clip.clipLeft);
    bounds.right = Math.max(bounds.right, clip.clipRight);
    bounds.top = Math.min(bounds.top, clip.clipTop);
    bounds.bottom = Math.max(bounds.bottom, clip.clipBottom);
  }

  /**
   * Bounds are ordinary cached geometry; matching entries do not cause a redraw. A changed view is
   * repainted inside its old and new extents widened by the sprite margins. Rules the original
   * shows through this (pinned in tests/composition-rules.test.mjs): repaint-box-miss (a wrapped
   * sprite bottom is outside the box, clear-5 frames 1269, 1310, 1334), repaint-box-parity (a
   * sprite crossing the box top restarts its doubled lines there, death-6-cp1 frame 375) and
   * hud-rows-do-not-scroll (an unchanged sprite's part over the HUD rows keeps its place when the
   * street scrolls, death-9-deep frame 916).
   */
  collectChangedEntityRectangles(): void {
    const { entities, renderer } = this.game;

    for (let slot = ENTITY_CAPACITY - 1; slot >= 0; slot--) {
      const view = requiredAt(renderer.entityViews, slot);
      const actor = requiredAt(entities.items, slot);

      view.dirty = this.updateDrawnState(view, actor, slot);

      if (!view.dirty) {
        continue;
      }

      // The old extent is repainted, so the dirty box starts as the view's previous extent.
      Object.assign(view.dirtyBox, view.box);

      if (isUnusedEntityRole(view.previousRole)) {
        actor.shownPose = undefined;
        view.pose = undefined;
        Object.assign(view.box, EMPTY_BOX);
      } else {
        this.placeEntityView(view, actor);
      }

      this.widenDirtyBox(view);
      this.mergeTouchingDirtyBoxes(view, slot);
    }
  }

  /**
   * Store what the slot would draw now (its column, row, facing and frame) in its view and report
   * whether any of it changed. The street prop's view takes its column and row from the first
   * artwork cell's owner and leaves its role and facing to the later check; the player's view also
   * takes a new origin correction when its frame changes.
   */
  private updateDrawnState(view: EntityRenderView, actor: Entity, slot: number): boolean {
    const { renderer } = this.game;

    if (slot === PROP_SLOT && actor.artwork === ArtworkVariant.Prop) {
      const anchorY = renderer.propAnchorY();

      // The prop stands where the first artwork cell's owner is, a row one band below the anchor.
      const changed = storeDrawnState(view, {
        previousProjectedX: viewColumn(renderer.firstBandWorldX),
        previousY: toByte(anchorY + LANE_BAND_HEIGHT),
        pose: actor.shownPose,
      });

      view.previousRole =
        view.previousProjectedX === 0 || anchorY === 0 ? EntityRole.Unused : actor.role;

      return changed;
    }

    const oldPose = view.pose;
    const changed = storeDrawnState(view, {
      previousRole: actor.role,
      previousProjectedX: viewColumn(actor.x),
      previousY: actor.y & EVEN_ROW_MASK,
      previousFacing: actor.facing,
      pose: actor.shownPose,
    });

    if (slot === 0 && oldPose !== actor.shownPose) {
      view.originCorrection =
        actor.animationFrame === PLAYER_POSE_WITH_OWN_ORIGIN
          ? PLAYER_POSE_ORIGIN_CORRECTION
          : actor.animationFrame;
    }

    return changed;
  }

  /** A changed view takes in the dirty box of each later changed view it touches, and clears it. */
  private mergeTouchingDirtyBoxes(view: EntityRenderView, slot: number): void {
    const { renderer } = this.game;

    for (let other = slot + 1; other < ENTITY_CAPACITY; other++) {
      const neighbour = requiredAt(renderer.entityViews, other);

      if (!neighbour.dirty || !dirtyBoxesTouch(view, neighbour)) {
        continue;
      }

      includeBox(view.dirtyBox, neighbour.dirtyBox);
      neighbour.dirty = false;
    }
  }

  /** Where the actor's current frame is drawn, in the byte columns and rows of the original. */
  private placeEntityView(view: EntityRenderView, actor: Entity): void {
    const pose = actor.shownPose;
    const origin = view.previousProjectedX;
    const { drawn } = pose ?? UNINITIALIZED_POSE_GEOMETRY;

    // The renderer draws a picture at the shipped resolution only; a sheet that states a larger
    // artScale needs the drawing side of it (the rules already play it identically).
    if (pose !== undefined && pose.artScale !== 1) {
      throw new RangeError(
        `The renderer cannot draw ${pose.image} at artScale ${String(pose.artScale)} yet; only artScale 1 is drawn`,
      );
    }

    // The rules hold the picture's measures in world units; the picture is placed in scene columns.
    const bearing = toPixels(drawn.bearing);
    const width = toPixels(drawn.width);
    let left: number;
    let right: number;

    if (actor.facing === Facing.Right) {
      left = toByte(origin + bearing);
      right = toByte(left + width);
    } else {
      // A mirrored picture is laid out inside the variant's artwork: its right edge is the artwork's
      // width from the origin, less the bearing. The original keeps this as a per-variant table of
      // "frame bottoms" whose ten values equal the variants' widths (tests/artwork-layout.test.mjs).
      right = toByte(origin + toPixels(heldArtwork(actor).width) - bearing);
      left = toByte(right - width);
    }

    if (right < left) {
      left = 0;
    }

    view.box.left = left;
    view.box.right = right;
    const bottom = toByte(view.previousY - drawn.bottomInset - view.originCorrection);

    view.box.bottom = bottom;
    view.box.top = toByte(bottom - drawn.height);
  }

  /** Grow the repaint box by the sprite margins and clamp it to the playfield. */
  private widenDirtyBox(view: EntityRenderView): void {
    view.dirtyBox.left = Math.max(
      0,
      Math.min(view.dirtyBox.left, view.box.left) - SPRITE_MARGIN_COLUMNS,
    );
    view.dirtyBox.right = Math.min(
      Screen.columns,
      Math.max(0, Math.max(view.dirtyBox.right, view.box.right) - SPRITE_MARGIN_COLUMNS),
    );
    view.dirtyBox.top = Math.max(0, Math.min(view.dirtyBox.top, view.box.top) - SPRITE_MARGIN_ROWS);
    const bottom = Math.max(view.dirtyBox.bottom, view.box.bottom) - SPRITE_MARGIN_ROWS;

    view.dirtyBox.bottom = bottom < 0 || bottom >= Screen.height ? Screen.height : bottom;
  }

  async shakeSceneAndPlayNoise(
    buffers: VideoBuffers,
    rows: number,
    environment: SceneFrameEnvironment,
  ): Promise<void> {
    const { renderer } = this.game;

    renderer.setCurrentRectangle({
      left: 0,
      right: Screen.columns,
      top: Screen.hud.bottom,
      bottom: toByte(Screen.height - rows),
    });
    renderer.flushCurrentRectangle(buffers, rows);
    environment.present();

    if (this.game.audio.soundEnabled) {
      await environment.playNoise();
    } else {
      await waitTimerTickChanges(environment.clock, 1);
    }

    renderer.clipTop = Screen.hud.bottom;
    renderer.clipBottom = Screen.height;
    renderer.flushCurrentRectangle(buffers, 0);
  }

  /**
   * One update of the scene: the camera advances, the entity render geometry is derived, and the
   * scene publishes the eight plane bytes the HUD's last tile row reads as its edge mask. The HUD
   * rows are painted with the scene's own palette; `useStagePalette` switches to the stage's.
   */
  private updateScene(): void {
    const { renderer } = this.game;

    this.game.background.advanceCamera();
    renderer.paletteBackground = SCENE_BACKGROUND_COLOR;
    renderer.paletteForegroundA = SCENE_FOREGROUND_A_COLOR;
    renderer.paletteForegroundB = SCENE_FOREGROUND_B_COLOR;
    this.game.renderPreparation.prepareEntitiesForRendering();

    // Glyph 255 reads these cells: the tiles of the first four artwork cells, then of cells 10 to 13.
    for (const [slot, record] of renderer.ownerCells.entries()) {
      renderer.primaryTiles[EDGE_MASK.firstCell + slot] = record.tile;
    }
  }

  private useStagePalette(): void {
    const { renderer } = this.game;

    renderer.paletteBackground = renderer.backgroundColor;
    renderer.paletteForegroundA = renderer.foregroundColorA;
    renderer.paletteForegroundB = renderer.foregroundColorB;
  }

  async renderEntitySceneAndPaceFrame(
    sprites: ReadonlyMap<string, IndexedBitmap>,
    buffers: VideoBuffers,
    environment: SceneFrameEnvironment,
  ): Promise<void> {
    const { renderer } = this.game;
    const pending = renderer.pendingBounds;

    this.updateScene();

    // Changes that stay inside the HUD rows are drawn before the street is scrolled.
    if (pending.top < Screen.hud.bottom && pending.bottom <= Screen.hud.bottom) {
      renderer.setCurrentRectangle(pending);
      renderer.repaintRectangle(buffers);
      this.resetDirtyRectangleToEmpty(pending);
    }

    this.resetDirtyRectangleToEmpty(renderer.flushBounds);
    this.followCameraScroll(buffers);
    this.collectChangedEntityRectangles();
    renderer.copyTop = 0;

    // The frame is drawn in two bands, the HUD rows and then the street: each pass clips every
    // entity's repaint box to its band. The street band uses the stage's own palette.
    for (const bottom of [Screen.hud.bottom, Screen.height]) {
      renderer.copyBottom = bottom;

      for (const slot of SPRITE_DRAW_ORDER) {
        if (requiredAt(renderer.entityViews, slot).dirty) {
          repaintEntityFromCache(renderer, sprites, buffers, slot);
        }
      }

      const top = Math.max(pending.top, renderer.copyTop);
      const lower = Math.min(pending.bottom, renderer.copyBottom);

      renderer.setCurrentRectangle({
        left: pending.left,
        right: pending.right,
        top,
        bottom: lower,
      });

      if (top <= lower) {
        composeEntitySprites(renderer, sprites, buffers);
      }

      if (bottom === Screen.hud.bottom) {
        this.useStagePalette();
      }

      renderer.copyTop = bottom;
    }

    this.resetDirtyRectangleToEmpty(pending);
    renderer.flushAccumulatedSceneRectangle(buffers);

    // A requested shake runs once.
    if (renderer.responsePending) {
      renderer.clearResponse();
      await this.shakeSceneAndPlayNoise(buffers, SHAKE_ROWS, environment);
    }

    await this.game.timing.paceGameFrame(environment.clock);
    this.game.session.stageTimerTickCountdown = Math.max(
      0,
      this.game.session.stageTimerTickCountdown - UPDATES_PER_FRAME,
    );
    this.game.timing.waitCountdown = Math.max(
      0,
      this.game.timing.waitCountdown - UPDATES_PER_FRAME,
    );
  }

  /** When the camera has moved right, shift every cached view and the work buffer's rows with it. */
  private followCameraScroll(buffers: VideoBuffers): void {
    const { renderer } = this.game;
    const column = this.game.camera.worldColumn % CAMERA_COLUMN_PERIOD;
    const previous = renderer.framePulse;

    if (column === previous) {
      return;
    }

    renderer.framePulse = column;

    if (column < previous) {
      return;
    }

    for (let slot = ENTITY_CAPACITY - 1; slot >= 0; slot--) {
      const view = requiredAt(renderer.entityViews, slot);

      if (view.box.left === EMPTY_BOX.left) {
        continue;
      }

      view.box.left = Math.max(0, view.box.left - SCROLL_COLUMNS);
      view.box.right = toByte(view.box.right - SCROLL_COLUMNS);
      view.previousProjectedX = toByte(view.previousProjectedX - SCROLL_COLUMNS);
    }

    renderer.scrollVideoWorkBufferRows(buffers);
  }
}
