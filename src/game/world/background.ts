import {
  BACKGROUND_COLUMNS,
  BACKGROUND_LAYOUTS,
  BACKGROUND_STARTS,
  type BackgroundCommand,
  type ColumnDefinition,
} from '../../data/backgrounds.js';
import { BYTE_HIGH_BIT, BYTE_MASK, requiredAt } from '../encoding.js';
import { getStreetPicture } from '../../data/street-pictures.js';
import { VideoMode } from '../rendering/video-format.js';
import { ENTITY_CAPACITY } from '../game-rules.js';

import type { GameComponents } from '../components.js';

export interface BackgroundDescriptor {
  kind: number;
  firstRow: number;
}
/** BackgroundWorld owns this subsystem's values and operations. */
/** Composite BackgroundColumn state; original encodings are decoded at the format boundary. */
export interface BackgroundColumn {
  status: number;
  delay: number;
  height: number;
  sourceCursor: number;
  source: ColumnDefinition | null;
  destinationCell: number;
  hold: number;
  repeat: number;
  pending: number;
}
/** Composite BackgroundOverlay state; original encodings are decoded at the format boundary. */
export interface BackgroundOverlay {
  status: number;
  tileCursor: number;
  heightIndex: number;
  fill: number;
}
export class BackgroundWorld {
  backgroundStream = 0;
  layout: readonly BackgroundCommand[] = [];
  stageLayoutSelector = 0;
  backgroundProcessingMode = 0;
  columns: BackgroundColumn[] = Array.from({ length: 7 }, () => ({
    status: 0,
    delay: 0,
    height: 0,
    sourceCursor: 0,
    source: null,
    destinationCell: 0,
    hold: 0,
    repeat: 0,
    pending: 0,
  }));

  overlays: BackgroundOverlay[] = Array.from({ length: 10 }, () => ({
    status: 0,
    tileCursor: 0,
    heightIndex: 0,
    fill: 0,
  }));

  active = 0;
  constructor(readonly game: GameComponents) {}
  resetBackgroundColumnSlots(): void {
    for (let slot = 0; slot < 7; slot++) {
      requiredAt(this.columns, slot).delay = 0;
      requiredAt(this.columns, slot).status = 255;
      requiredAt(this.columns, slot).hold = 255;
      requiredAt(this.columns, slot).repeat = 255;
    }

    for (let slot = 0; slot < 10; slot++) {
      requiredAt(this.overlays, slot).status = 255;
    }
  }

  initializeBackgroundColumnStream(): number {
    const start = requiredAt(
      requiredAt(BACKGROUND_STARTS, this.game.session.active.variant),
      this.game.session.active.difficulty,
    );

    const active = this.game.session.active;
    const profile = this.game.renderer.videoMode === VideoMode.Ega ? 'ega' : 'cga';
    const picture = getStreetPicture(active.variant, active.difficulty, profile);

    this.game.renderer.street = picture ? { picture, firstColumn: start.worldColumn } : undefined;
    this.layout = requiredAt(BACKGROUND_LAYOUTS, this.stageLayoutSelector);
    this.backgroundStream = start.cursor;
    this.backgroundProcessingMode = 1;

    return start.worldColumn;
  }

  setBackgroundProcessingMode(mode: number): void {
    this.backgroundProcessingMode = mode & 255;
  }

  randomizeRendererResponsePhases(): void {
    if (this.game.renderer.rendererResponseCount & BYTE_HIGH_BIT) {
      return;
    }

    this.game.camera.sampleHitOffsets(this.game.randomInteger);
  }

  advanceRendererResponsePhase(): void {
    const response = this.game.renderer.rendererResponseCount;

    if (response & BYTE_HIGH_BIT) {
      return;
    }

    this.game.renderer.rendererResponseCount = response === 0 ? 255 : response - 1;
    const offset = this.game.camera.hitOffsetPixels(response);

    this.game.renderer.rendererResponsePhase = offset;
    this.game.renderer.rendererCombinedPhase = this.game.camera.phaseDuringHit(offset);
  }

  advanceBackgroundTileColumns(): void {
    for (let slot = 6; slot >= 0; slot--) {
      if (requiredAt(this.columns, slot).status & BYTE_HIGH_BIT) {
        continue;
      }

      const delay = requiredAt(this.columns, slot).delay;

      if (delay !== 0) {
        if (delay & BYTE_HIGH_BIT) {
          continue;
        }

        const remaining = (delay - 1) & BYTE_MASK;

        requiredAt(this.columns, slot).delay = remaining & 255;

        if (!(remaining & BYTE_HIGH_BIT)) {
          continue;
        }
      }

      const overlay = requiredAt(this.columns, slot).hold;

      if (!(overlay & BYTE_HIGH_BIT)) {
        requiredAt(this.overlays, overlay).status = 39;
        requiredAt(this.columns, slot).hold = 255;
      }

      const source = requiredAt(this.columns, slot).sourceCursor;
      const destination = requiredAt(this.columns, slot).destinationCell;
      const height = requiredAt(this.columns, slot).height || 1;

      for (let row = 0; row < height; row++) {
        const column = requiredAt(this.columns, slot).source;

        if (!column) {
          throw new Error('Missing background column artwork');
        }

        this.game.renderer.primaryTiles[destination + row * 40] = requiredAt(
          requiredAt(column.tiles, source),
          row,
        );
      }

      const next = source + 1;

      requiredAt(this.columns, slot).sourceCursor = next & 65535;
      requiredAt(this.columns, slot).status = (requiredAt(this.columns, slot).status - 1) & 255;

      if (requiredAt(this.columns, slot).status & BYTE_HIGH_BIT) {
        const linked = requiredAt(this.columns, slot).repeat;

        if (!(linked & BYTE_HIGH_BIT)) {
          requiredAt(this.columns, linked).delay = Number(slot >= linked);
        }
      }
    }

    for (let row = 0; row < 3; row++) {
      this.game.renderer.primaryTiles[999 + -(row * 40)] =
        requiredAt(this.game.renderer.primaryTiles, 879 + -(row * 40)) & 255;
    }

    for (let row = 3; row < 6; row++) {
      this.game.renderer.primaryTiles[999 + -(row * 40)] = 0;
    }
  }

  paintBackgroundOverlayColumns(): void {
    for (let slot = 9; slot >= 0; slot--) {
      if (requiredAt(this.overlays, slot).status & BYTE_HIGH_BIT) {
        continue;
      }

      const height = requiredAt(this.overlays, slot).heightIndex;
      const pointer = requiredAt(this.overlays, slot).tileCursor;

      if (height > 24) {
        throw new Error(`Invalid original overlay height ${String(height)}`);
      }

      for (let row = height; row >= 0; row--) {
        this.game.renderer.overlayTiles[pointer + row * 40] = requiredAt(this.overlays, slot).fill;
      }

      requiredAt(this.overlays, slot).tileCursor = pointer - 1;

      requiredAt(this.overlays, slot).status = (requiredAt(this.overlays, slot).status - 1) & 255;
    }
  }

  shiftTileViewportLeft(): void {
    for (let cell = 0; cell < 839; cell++) {
      this.game.renderer.primaryTiles[160 + cell] =
        requiredAt(this.game.renderer.primaryTiles, 161 + cell) & 255;
    }
  }

  clearViewportRightColumn(): void {
    for (let row = 0; row < 21; row++) {
      this.game.renderer.primaryTiles[199 + row * 40] = 0;
    }
  }

  advanceSceneScrollAndTileCache(): void {
    const movement = this.game.camera.advance(this.game.stage.encounter.scrollGate);

    if (movement.distancePixels > 0) {
      this.game.motion.scrollActorsLeft(movement.distancePixels);
    }

    this.advanceRendererResponsePhase();

    if (movement.shiftTileGrid) {
      this.shiftTileViewportLeft();
    }

    if (movement.crossedColumn) {
      this.clearViewportRightColumn();
      this.advanceBackgroundTileColumns();
      this.paintBackgroundOverlayColumns();
    }
  }

  readBackgroundColumnDescriptorOperand(): BackgroundDescriptor {
    const command = requiredAt(this.layout, this.backgroundStream);

    if (command.kind !== 'column') {
      throw new Error('Expected a background column command');
    }

    return { kind: command.descriptor, firstRow: command.firstRow };
  }

  initializeBackgroundColumnSlot(
    slot: number,
    descriptor: BackgroundDescriptor,
    overlayColor: number,
  ): void {
    const definition = requiredAt(BACKGROUND_COLUMNS, descriptor.kind);
    const column = requiredAt(this.columns, slot);

    column.delay = 255;
    column.repeat = 255;
    column.pending = 1;
    column.status = definition.columns;
    column.height = definition.height;
    column.source = definition;
    column.sourceCursor = 0;
    const destination = descriptor.firstRow * 40 + 39;

    column.destinationCell = destination;

    if (overlayColor & BYTE_HIGH_BIT) {
      return;
    }

    for (let overlay = 9; overlay >= 0; overlay--) {
      if (requiredAt(this.overlays, overlay).status !== 255) {
        continue;
      }

      requiredAt(this.columns, slot).hold = overlay & 255;
      requiredAt(this.overlays, overlay).status = 128;
      requiredAt(this.overlays, overlay).heightIndex =
        (requiredAt(this.columns, slot).height - 1) & 255;
      requiredAt(this.overlays, overlay).fill = overlayColor & 255;
      requiredAt(this.overlays, overlay).tileCursor = destination;

      return;
    }
  }

  interpretBackgroundColumnStream(): void {
    for (;;) {
      this.randomizeRendererResponsePhases();
      const command = requiredAt(this.layout, this.backgroundStream);

      if (command.kind === 'column') {
        const firstBank = command.bank === 'primary';
        const color = command.overlay ? command.color : 255;
        const free = this.game.entities.findFreeAuxiliarySlotDescending(firstBank ? 4 : 6);

        if (!free.found) {
          return;
        }

        const descriptor = this.readBackgroundColumnDescriptorOperand();

        this.backgroundStream++;
        this.initializeBackgroundColumnSlot(free.slot, descriptor, color);

        if (!firstBank) {
          requiredAt(this.columns, free.slot).delay = 0;
          continue;
        }

        let linked = false;

        for (let slot = ENTITY_CAPACITY - 1; slot >= 0; slot--) {
          if (
            requiredAt(this.columns, slot).status & BYTE_HIGH_BIT ||
            requiredAt(this.columns, slot).pending !== 0 ||
            !(requiredAt(this.columns, slot).repeat & BYTE_HIGH_BIT)
          ) {
            continue;
          }

          requiredAt(this.columns, slot).repeat = free.slot & 255;
          linked = true;
          break;
        }

        if (!linked) {
          requiredAt(this.columns, free.slot).delay = 0;
        }

        requiredAt(this.columns, free.slot).pending = 0;
        continue;
      }

      if (command.kind === 'wait') {
        if (!this.game.camera.hasPassedColumn(command.worldColumn)) {
          return;
        }

        this.backgroundStream++;
        continue;
      }

      for (let slot = 6; slot >= 0; slot--) {
        if (
          !(requiredAt(this.columns, slot).status & BYTE_HIGH_BIT) &&
          requiredAt(this.columns, slot).status >= 2
        ) {
          return;
        }
      }

      this.game.stage.encounter.scrollGate = 'background-held';

      return;
    }
  }
}
