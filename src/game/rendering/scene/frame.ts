import { ArtworkVariant } from '../../../data/artwork-rules.js';
import { VARIANT_FRAME_BOTTOMS } from '../../../data/entity-rules.js';
import { ENTITY_CAPACITY, Facing, FrameState } from '../../game-rules.js';

import type { TileRectangle } from '../tiles.js';
import { BYTE_HIGH_BIT, BYTE_MASK, requiredAt } from '../../encoding.js';

import type { GameComponents } from '../../components.js';
import type { IndexedBitmap } from '../../../resources.js';
import type { VideoBuffers } from '../video-buffers.js';
import { type GameClock, waitTimerTickChanges } from '../../clock.js';

export interface SceneContinuation {
  advance(): void;
}
export interface SceneFrameEnvironment {
  clock: GameClock;
  playNoise(): Promise<void>;
  present(): void;
}
/** SceneFrames owns this subsystem's values and operations. */
export class SceneFrames {
  constructor(readonly game: GameComponents) {}
  resetDirtyRectangleToEmpty(bounds: TileRectangle): void {
    Object.assign(bounds, { left: 255, right: 0, top: 255, bottom: 0 });
  }

  includeCurrentRectangleInBounds(bounds: TileRectangle): void {
    const clip = this.game.renderer;

    bounds.left = Math.min(bounds.left, clip.clipLeft);
    bounds.right = Math.max(bounds.right, clip.clipRight);
    bounds.top = Math.min(bounds.top, clip.clipTop);
    bounds.bottom = Math.max(bounds.bottom, clip.clipBottom);
  }

  /** Bounds are ordinary cached geometry; matching entries do not cause a redraw. */
  collectChangedEntityRectangles(): void {
    for (let entity = ENTITY_CAPACITY - 1; entity >= 0; entity--) {
      let changed = 0;
      const view = requiredAt(this.game.renderer.entityViews, entity);
      const record = <Field extends keyof typeof view>(
        field: Field,
        value: (typeof view)[Field],
      ): void => {
        if (view[field] !== value) {
          view[field] = value;
          changed++;
        }
      };

      if (
        entity === 4 &&
        requiredAt(this.game.entities.items, 4).assetVariant === ArtworkVariant.Prop
      ) {
        record(
          'previousProjectedX',
          ((this.game.renderer.firstBandX >>> 1) |
            ((requiredAt(this.game.renderer.derivedMasks, 0) & 1) << 7)) &
            252,
        );
        record('previousY', (requiredAt(this.game.renderer.regions, 0).y + 42) % 256);
        record('frame', requiredAt(this.game.entities.items, 4).renderedFrame);
        requiredAt(this.game.renderer.entityViews, 4).previousRole =
          (requiredAt(this.game.renderer.entityViews, 4).previousProjectedX === 0 ||
          requiredAt(this.game.renderer.regions, 0).y === 0
            ? 255
            : requiredAt(this.game.entities.items, 4).role) & 255;
      } else {
        record('previousRole', requiredAt(this.game.entities.items, entity).role);
        record(
          'previousProjectedX',
          Math.floor(requiredAt(this.game.entities.items, entity).x / 8) * 4,
        );
        record('previousY', requiredAt(this.game.entities.items, entity).y & 254);
        record('previousFacing', requiredAt(this.game.entities.items, entity).facing);
        const oldFrame = requiredAt(this.game.renderer.entityViews, entity).frame;

        record('frame', requiredAt(this.game.entities.items, entity).renderedFrame);

        if (
          entity === 0 &&
          oldFrame !== requiredAt(this.game.entities.items, entity).renderedFrame
        ) {
          requiredAt(this.game.renderer.entityViews, 0).originCorrection =
            (requiredAt(this.game.entities.items, 0).animationFrame === 12
              ? 8
              : requiredAt(this.game.entities.items, 0).animationFrame) & 255;
        }
      }

      requiredAt(this.game.renderer.entityViews, entity).dirty = changed & 255;

      if (changed === 0) {
        continue;
      }

      requiredAt(this.game.renderer.entityViews, entity).dirtyLeft =
        requiredAt(this.game.renderer.entityViews, entity).left & 255;
      requiredAt(this.game.renderer.entityViews, entity).dirtyRight =
        requiredAt(this.game.renderer.entityViews, entity).right & 255;
      requiredAt(this.game.renderer.entityViews, entity).dirtyTop =
        requiredAt(this.game.renderer.entityViews, entity).top & 255;
      requiredAt(this.game.renderer.entityViews, entity).dirtyBottom =
        requiredAt(this.game.renderer.entityViews, entity).bottom & 255;

      if (requiredAt(this.game.renderer.entityViews, entity).previousRole & BYTE_HIGH_BIT) {
        requiredAt(this.game.entities.items, entity).renderedFrame = FrameState.Uninitialized;
        requiredAt(this.game.renderer.entityViews, entity).frame = 255;
        requiredAt(this.game.renderer.entityViews, entity).left = 255;
        requiredAt(this.game.renderer.entityViews, entity).top = 255;
        requiredAt(this.game.renderer.entityViews, entity).right = 0;
        requiredAt(this.game.renderer.entityViews, entity).bottom = 0;
      } else {
        const frame = requiredAt(this.game.entities.items, entity).renderedFrame;
        const origin = requiredAt(this.game.renderer.entityViews, entity).previousProjectedX;
        const bearing = this.game.geometry.frameDefinition(frame).drawn.bearing;
        const width = this.game.geometry.frameDefinition(frame).drawn.width;
        let left: number;
        let right: number;

        if (requiredAt(this.game.entities.items, entity).facing === Facing.Right) {
          left = (origin + bearing) & BYTE_MASK;
          right = (left + width) & BYTE_MASK;
        } else {
          right =
            (origin +
              requiredAt(
                VARIANT_FRAME_BOTTOMS,
                requiredAt(this.game.entities.items, entity).assetVariant,
              ) -
              bearing) &
            BYTE_MASK;
          left = (right - width) & BYTE_MASK;
        }

        if (right < left) {
          left = 0;
        }

        requiredAt(this.game.renderer.entityViews, entity).left = left & 255;
        requiredAt(this.game.renderer.entityViews, entity).right = right & 255;
        const bottom =
          (requiredAt(this.game.renderer.entityViews, entity).previousY -
            this.game.geometry.frameDefinition(frame).drawn.bottomInset -
            requiredAt(this.game.renderer.entityViews, entity).originCorrection) &
          BYTE_MASK;

        requiredAt(this.game.renderer.entityViews, entity).bottom = bottom & 255;
        requiredAt(this.game.renderer.entityViews, entity).top =
          (bottom - this.game.geometry.frameDefinition(frame).drawn.height) & 255;
      }

      requiredAt(this.game.renderer.entityViews, entity).dirtyLeft =
        Math.max(
          0,
          Math.min(
            requiredAt(this.game.renderer.entityViews, entity).dirtyLeft,
            requiredAt(this.game.renderer.entityViews, entity).left,
          ) - 12,
        ) & 255;
      requiredAt(this.game.renderer.entityViews, entity).dirtyRight =
        Math.min(
          160,
          Math.max(
            0,
            Math.max(
              requiredAt(this.game.renderer.entityViews, entity).dirtyRight,
              requiredAt(this.game.renderer.entityViews, entity).right,
            ) - 12,
          ),
        ) & 255;
      requiredAt(this.game.renderer.entityViews, entity).dirtyTop =
        Math.max(
          0,
          Math.min(
            requiredAt(this.game.renderer.entityViews, entity).dirtyTop,
            requiredAt(this.game.renderer.entityViews, entity).top,
          ) - 50,
        ) & 255;
      const bottom =
        Math.max(
          requiredAt(this.game.renderer.entityViews, entity).dirtyBottom,
          requiredAt(this.game.renderer.entityViews, entity).bottom,
        ) - 50;

      requiredAt(this.game.renderer.entityViews, entity).dirtyBottom =
        (bottom < 0 || bottom >= 200 ? 200 : bottom) & 255;

      for (let other = entity + 1; other < 5; other++) {
        if (requiredAt(this.game.renderer.entityViews, other).dirty === 0) {
          continue;
        }

        if (
          requiredAt(this.game.renderer.entityViews, entity).dirtyLeft >=
            requiredAt(this.game.renderer.entityViews, other).dirtyRight ||
          requiredAt(this.game.renderer.entityViews, other).dirtyLeft >
            requiredAt(this.game.renderer.entityViews, entity).dirtyRight ||
          requiredAt(this.game.renderer.entityViews, entity).dirtyTop >=
            requiredAt(this.game.renderer.entityViews, other).dirtyBottom ||
          requiredAt(this.game.renderer.entityViews, other).dirtyTop >
            requiredAt(this.game.renderer.entityViews, entity).dirtyBottom
        ) {
          continue;
        }

        requiredAt(this.game.renderer.entityViews, entity).dirtyLeft =
          Math.min(
            requiredAt(this.game.renderer.entityViews, entity).dirtyLeft,
            requiredAt(this.game.renderer.entityViews, other).dirtyLeft,
          ) & 255;
        requiredAt(this.game.renderer.entityViews, entity).dirtyTop =
          Math.min(
            requiredAt(this.game.renderer.entityViews, entity).dirtyTop,
            requiredAt(this.game.renderer.entityViews, other).dirtyTop,
          ) & 255;
        requiredAt(this.game.renderer.entityViews, entity).dirtyRight =
          Math.max(
            requiredAt(this.game.renderer.entityViews, entity).dirtyRight,
            requiredAt(this.game.renderer.entityViews, other).dirtyRight,
          ) & 255;
        requiredAt(this.game.renderer.entityViews, entity).dirtyBottom =
          Math.max(
            requiredAt(this.game.renderer.entityViews, entity).dirtyBottom,
            requiredAt(this.game.renderer.entityViews, other).dirtyBottom,
          ) & 255;
        requiredAt(this.game.renderer.entityViews, other).dirty = 0;
      }
    }
  }

  async shakeSceneAndPlayNoise(
    buffers: VideoBuffers,
    rows: number,
    environment: SceneFrameEnvironment,
  ): Promise<void> {
    this.game.renderer.setCurrentRectangle({
      left: 0,
      right: 160,
      top: 32,
      bottom: (200 - rows) & BYTE_MASK,
    });
    this.game.renderer.flushCurrentRectangle(buffers, rows);
    environment.present();

    if (this.game.audio.soundEnabled) {
      await environment.playNoise();
    } else {
      await waitTimerTickChanges(environment.clock, 1);
    }

    this.game.renderer.clipTop = 32;
    this.game.renderer.clipBottom = 200;
    this.game.renderer.flushCurrentRectangle(buffers, 0);
  }

  async renderEntitySceneAndPaceFrame(
    sprites: readonly IndexedBitmap[],
    buffers: VideoBuffers,
    scene: SceneContinuation,
    environment: SceneFrameEnvironment,
  ): Promise<void> {
    scene.advance();
    this.game.renderer.alignRendererRegionsAndCollectDirtyBits();

    if (this.game.renderer.pendingBounds.top < 32 && this.game.renderer.pendingBounds.bottom < 33) {
      this.game.renderer.setCurrentRectangle({
        left: this.game.renderer.pendingBounds.left,
        right: this.game.renderer.pendingBounds.right,
        top: this.game.renderer.pendingBounds.top,
        bottom: this.game.renderer.pendingBounds.bottom,
      });
      this.game.renderer.renderAndFlushEnabledRectangle(buffers);
      this.resetDirtyRectangleToEmpty(this.game.renderer.pendingBounds);
    }

    this.resetDirtyRectangleToEmpty(this.game.renderer.flushBounds);
    const column = this.game.camera.worldColumn % 256;
    const previous = this.game.renderer.framePulse;

    if (column !== previous) {
      this.game.renderer.framePulse = column & 255;

      if (column >= previous) {
        for (let entity = ENTITY_CAPACITY - 1; entity >= 0; entity--) {
          if (requiredAt(this.game.renderer.entityViews, entity).left === 255) {
            continue;
          }

          requiredAt(this.game.renderer.entityViews, entity).left =
            Math.max(0, requiredAt(this.game.renderer.entityViews, entity).left - 4) & 255;
          requiredAt(this.game.renderer.entityViews, entity).right =
            (requiredAt(this.game.renderer.entityViews, entity).right - 4) & 255;
          requiredAt(this.game.renderer.entityViews, entity).previousProjectedX =
            (requiredAt(this.game.renderer.entityViews, entity).previousProjectedX - 4) & 255;
        }

        this.game.renderer.scrollVideoWorkBufferRowAddresses(buffers);
      }
    }

    this.collectChangedEntityRectangles();
    this.game.renderer.copyTop = 0;

    for (;;) {
      const bottom = (this.game.renderer.bandBottom - 49) & BYTE_MASK & 254;

      this.game.renderer.copyBottom = (bottom >= 200 ? 200 : bottom) & 255;

      if (requiredAt(this.game.renderer.entityViews, 3).dirty !== 0) {
        this.game.renderer.renderClippedEntityBackgroundRectangle(sprites, buffers, 3);
      }

      if (requiredAt(this.game.renderer.entityViews, 2).dirty !== 0) {
        this.game.renderer.renderClippedEntityBackgroundRectangle(sprites, buffers, 2);
      }

      if (requiredAt(this.game.renderer.entityViews, 1).dirty !== 0) {
        this.game.renderer.renderClippedEntityBackgroundRectangle(sprites, buffers, 1);
      }

      if (requiredAt(this.game.renderer.entityViews, 0).dirty !== 0) {
        this.game.renderer.renderClippedEntityBackgroundRectangle(sprites, buffers, 0);
      }

      if (requiredAt(this.game.renderer.entityViews, 4).dirty !== 0) {
        this.game.renderer.renderClippedEntityBackgroundRectangle(sprites, buffers, 4);
      }

      const top = Math.max(this.game.renderer.pendingBounds.top, this.game.renderer.copyTop);
      const lower = Math.min(
        this.game.renderer.pendingBounds.bottom,
        this.game.renderer.copyBottom,
      );

      this.game.renderer.setCurrentRectangle({
        left: this.game.renderer.pendingBounds.left,
        right: this.game.renderer.pendingBounds.right,
        top,
        bottom: lower,
      });

      if (top <= lower) {
        this.game.renderer.composeEntitySpritesInCurrentRectangle(sprites, buffers);
      }

      while (this.game.renderer.bandBottom !== 255) {
        scene.advance();
        this.game.renderer.alignRendererRegionsAndCollectDirtyBits();
      }

      if (this.game.renderer.copyBottom === 200) {
        break;
      }

      this.game.renderer.copyTop = this.game.renderer.copyBottom & 255;
    }

    this.resetDirtyRectangleToEmpty(this.game.renderer.pendingBounds);
    this.game.renderer.flushAccumulatedSceneRectangle(buffers);

    if (!(this.game.renderer.rendererResponseCount & BYTE_HIGH_BIT)) {
      this.game.renderer.rendererResponseCount = 255;
      await this.shakeSceneAndPlayNoise(buffers, 4, environment);
    }

    await this.game.timing.paceGameFrame(environment.clock);
    this.game.session.stageTimerTickCountdown =
      Math.max(0, this.game.session.stageTimerTickCountdown - 3) & 255;
    this.game.timing.waitCountdown = Math.max(0, this.game.timing.waitCountdown - 3) & 255;
  }
}
