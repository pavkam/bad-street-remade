import { SCROLL_PHASE_PROGRESS } from '../../data/scroll-timing.js';
import {
  BACKGROUND_COLUMNS,
  BACKGROUND_LAYOUTS,
  BACKGROUND_STARTS,
  type BackgroundCommand,
  type ColumnDefinition,
} from '../../data/backgrounds.js';
import { BYTE_HIGH_BIT, BYTE_MASK, requiredAt } from '../encoding.js';
import { ENTITY_CAPACITY, isUnusedEntityRole } from '../game-rules.js';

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
  responses: number[] = [0, 0, 0, 0];
  cameraScrollStep = 0;
  cameraTilePhase = 0;
  tileScrollProgress = 0;
  worldColumn = 0;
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

  firstWorldColumn = 0;
  setupEndColumn = 0;
  scrollThreshold = 0;
  accumulatedScroll = 0;
  scrollPaused = 0;
  pendingScroll = 0;
  savedThreshold = 0;
  scrollBoundary = 0;
  titleTileCount = 0;
  savedScrollParameter = 0;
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

  initializeBackgroundColumnStream(): void {
    const start = requiredAt(
      requiredAt(BACKGROUND_STARTS, this.game.session.active.variant),
      this.game.session.active.difficulty,
    );

    this.firstWorldColumn = start.worldColumn;
    this.layout = requiredAt(BACKGROUND_LAYOUTS, this.stageLayoutSelector);
    this.backgroundStream = start.cursor;
    this.backgroundProcessingMode = 1;
  }

  setBackgroundProcessingMode(mode: number): void {
    this.backgroundProcessingMode = mode & 255;
  }

  randomizeRendererResponsePhases(): void {
    if (this.game.renderer.rendererResponseCount & BYTE_HIGH_BIT) {
      return;
    }

    for (let phase = 3; phase >= 0; phase--) {
      this.game.background.responses[phase] = this.game.randomInteger(100) & 255;
    }
  }

  advanceRendererResponsePhase(): void {
    const response = this.game.renderer.rendererResponseCount;

    if (response & BYTE_HIGH_BIT) {
      return;
    }

    this.game.renderer.rendererResponseCount = (this.game.renderer.rendererResponseCount - 1) & 255;
    const phase = requiredAt(this.game.background.responses, response & 3) & 3;

    this.game.renderer.rendererResponsePhase = phase & 255;
    const combined = (phase + this.cameraTilePhase) & BYTE_MASK;

    this.game.renderer.rendererCombinedPhase =
      (combined > 7 ? (combined - phase - 1) & BYTE_MASK : combined) & 255;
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
          this.game.renderer.workspace.motionCalculation =
            (this.game.renderer.workspace.motionCalculation & 65280) | (linked & 255);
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

      this.game.renderer.workspace.motionCalculation = pointer & 65535;

      for (let row = height; row >= 0; row--) {
        this.game.renderer.overlayTiles[pointer + row * 40] = requiredAt(this.overlays, slot).fill;
      }

      requiredAt(this.overlays, slot).tileCursor = pointer - 1;

      requiredAt(this.overlays, slot).status = (requiredAt(this.overlays, slot).status - 1) & 255;
    }
  }

  shiftTileViewportLeft(): void {
    if (this.tileScrollProgress < 13) {
      return;
    }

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

  updateScrollRequestFromPlayerX(): void {
    const player = this.game.entities.playerEntitySlot;
    const x = requiredAt(this.game.entities.items, player).x & 255;
    const old = this.titleTileCount;
    let requested = old;

    if (requiredAt(this.game.entities.items, player).x >>> 8 !== 0) {
      requested = 2;
    } else if (old === 0) {
      if (x >= 190) {
        requested = 1;
      }
    } else if (old === 1) {
      if (x >= 205) {
        requested = 2;
      } else if (x < 188) {
        requested = 0;
      }
    } else if (x < 203) {
      requested = 1;
    }

    this.titleTileCount = requested & 255;

    if (requested !== this.cameraScrollStep) {
      this.cameraScrollStep = (requested < this.cameraScrollStep ? 0 : 8) & 255;
    }
  }

  advanceSceneScrollAndTileCache(): void {
    this.scrollPaused = 0;
    this.savedThreshold = this.scrollThreshold & 255;
    this.scrollBoundary = 255;
    const step = this.cameraScrollStep;

    if (this.game.stage.encounter.scrollGate === 'scrolling' && step !== 0) {
      const phase = (this.cameraTilePhase - step) & BYTE_MASK;
      const previous = this.accumulatedScroll;

      if (phase < 8) {
        this.cameraTilePhase = phase & 255;
        const progress = requiredAt(
          SCROLL_PHASE_PROGRESS,
          (step * 8 + phase + (step & 32 ? 1 : 0)) & BYTE_MASK,
        );

        this.tileScrollProgress = progress & 255;

        if (previous < progress) {
          this.accumulatedScroll = progress & 255;
          this.scrollBoundary = previous & 255;
        }
      } else {
        this.cameraTilePhase = phase & 7 & 255;

        if (previous < 13) {
          this.tileScrollProgress = 13;
          this.scrollBoundary = previous & 255;
        }

        this.scrollPaused = 1;
        this.accumulatedScroll = 0;
        this.worldColumn = (this.worldColumn + 1) & 65535;
      }

      for (let entity = ENTITY_CAPACITY - 1; entity >= 0; entity--) {
        const actor = requiredAt(this.game.entities.items, entity);

        if (isUnusedEntityRole(actor.role)) {
          continue;
        }

        actor.linkedAnchorX = (actor.linkedAnchorX - step) & 255;
        const x = actor.x & 255;

        actor.x = (actor.x & 65280) | ((x - step) & 255);

        if (x < step) {
          actor.x = (actor.x & 255) | ((((actor.x >>> 8) ^ 1) & 255) << 8);
        }
      }
    }

    this.advanceRendererResponsePhase();
    const callbackDelay = this.pendingScroll;

    if (callbackDelay !== 0) {
      this.pendingScroll = (callbackDelay - 1) & 255;
    }

    if ((callbackDelay === 0 || this.pendingScroll !== 0) && this.scrollPaused === 0) {
      this.pendingScroll = (this.pendingScroll + 1) & 255;
    }

    if (!(this.scrollBoundary & BYTE_HIGH_BIT)) {
      this.shiftTileViewportLeft();
    }

    if (this.scrollPaused !== 0) {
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

    const descriptor = { kind: command.descriptor, firstRow: command.firstRow };

    this.game.renderer.workspace.sourceOrOverlay =
      (this.game.renderer.workspace.sourceOrOverlay & 65280) | (descriptor.kind & 255);
    this.game.renderer.workspace.descriptorPointer =
      (this.game.renderer.workspace.descriptorPointer & 65280) | (descriptor.firstRow & 255);

    return descriptor;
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

      this.game.renderer.workspace.descriptorPointer =
        (this.game.renderer.workspace.descriptorPointer & 255) | (255 << 8);

      if (command.kind === 'column') {
        const firstBank = command.bank === 'primary';
        const color = command.overlay ? command.color : 255;

        this.game.renderer.workspace.descriptorPointer =
          (this.game.renderer.workspace.descriptorPointer & 255) | ((color & 255) << 8);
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
        if (command.worldColumn >= (this.worldColumn & 255)) {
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
