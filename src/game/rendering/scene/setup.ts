import { HUD_TILE_TEMPLATE, STAGE_PANEL_DESTINATIONS } from '../../../data/hud-layout.js';
import { TILE_TEXT } from '../../../data/tile-text.js';
import { BYTE_MASK, requiredAt } from '../../encoding.js';
import { ENTITY_CAPACITY, EntityRole, SoundSequence } from '../../game-rules.js';

import type { GameComponents } from '../../components.js';
import { drawEncodedTileText, type InvalidateTiles } from '../tiles.js';

const TILE_SIDE = 8;
const INTRO_CELL_COUNT = 1000;
const INTRO_PATTERN_BYTES = INTRO_CELL_COUNT * TILE_SIDE;
const INTRO_PRIMARY_OFFSET = INTRO_PATTERN_BYTES;
const INTRO_COLOR_OFFSET = INTRO_PRIMARY_OFFSET + INTRO_CELL_COUNT;
const INTRO_BACKGROUND_OFFSET = INTRO_COLOR_OFFSET + INTRO_CELL_COUNT;

/** SceneSetup owns this subsystem's values and operations. */
export class SceneSetup {
  introPatterns = new Uint8Array(INTRO_PATTERN_BYTES);
  introCells = new Uint8Array(INTRO_CELL_COUNT);
  introColors = new Uint8Array(INTRO_CELL_COUNT);
  introBackground = 0;

  /** Decode the opening image adapter at the same point in startup as the original title load. */
  initializeTitleArtwork(intro: Uint8Array): void {
    this.introPatterns.set(intro.subarray(0, INTRO_PATTERN_BYTES));
    this.introCells.set(intro.subarray(INTRO_PRIMARY_OFFSET, INTRO_COLOR_OFFSET));
    this.introColors.set(intro.subarray(INTRO_COLOR_OFFSET, INTRO_BACKGROUND_OFFSET));
    this.introBackground = intro[INTRO_BACKGROUND_OFFSET] ?? 0;
  }

  constructor(readonly game: GameComponents) {}
  resetStageAttackProgress(): void {
    this.game.entities.jumpMomentum = 0;
  }

  resetAuxiliaryPoolsAndStageLookup(): void {
    for (let cell = 25; cell >= 0; cell--) {
      requiredAt(this.game.renderer.ownerCells, cell).savedOwner = 255;
      requiredAt(this.game.renderer.ownerCells, cell).owner = 255;
    }

    for (let entity = ENTITY_CAPACITY - 1; entity >= 0; entity--) {
      requiredAt(this.game.entities.items, entity).role = EntityRole.Unused;
      requiredAt(this.game.entities.items, entity).assetVariant = 255;
    }

    this.resetStageAttackProgress();
  }

  invalidateFirstSceneTileRow(): void {
    for (let cell = 39; cell >= 0; cell--) {
      this.game.renderer.overlayTiles[120 + cell] = 6;
      this.game.renderer.primaryTiles[120 + cell] = 255;
    }
  }

  resetSceneTileOverlayAttributes(): void {
    this.game.renderer.overlayTiles.fill(7, 184);
  }

  clearSceneTileViewport(invalidate: InvalidateTiles): void {
    this.game.renderer.primaryTiles.fill(0, 160, 1000);
    invalidate({ left: 0, right: 160, top: 0, bottom: 200 });
  }

  resetViewportAndSceneTiles(invalidate: InvalidateTiles): void {
    this.game.background.cameraScrollStep = 0;
    this.game.renderer.backgroundColor = 6;
    this.resetSceneTileOverlayAttributes();
    this.clearSceneTileViewport(invalidate);
  }

  resetViewportRenderFlags(): void {
    this.game.background.scrollThreshold = 0;
    this.game.renderer.sceneMode = 80;
  }

  loadSceneResourceAndResetViewport(color: number, invalidate: InvalidateTiles): void {
    this.game.renderer.sceneParameter = color & 255;
    this.resetAuxiliaryPoolsAndStageLookup();
    this.resetViewportAndSceneTiles(invalidate);
    this.resetViewportRenderFlags();
    this.game.background.cameraScrollStep = 0;
    this.game.background.accumulatedScroll = 0;
    this.game.background.pendingScroll = 0;
    this.game.background.worldColumn = 0;
    this.game.stage.encounter.scrollGate = 'scrolling';
    this.game.background.cameraTilePhase = 7;
    this.game.renderer.paletteForegroundA = this.game.renderer.defaultForegroundColor & 255;
    this.game.renderer.paletteForegroundB = 0;
    this.game.renderer.backgroundColor = color & 255;
    this.game.renderer.overlayParameter = color & 255;
    this.invalidateFirstSceneTileRow();
  }

  buildHudTileTemplate(invalidate: InvalidateTiles): void {
    for (let cell = 119; cell >= 0; cell--) {
      const tile = requiredAt(HUD_TILE_TEMPLATE, cell) & BYTE_MASK;

      this.game.renderer.primaryTiles[cell] = tile & 255;
      this.game.renderer.overlayTiles[cell] = (tile === 0 ? 1 : 7) & 255;
    }

    invalidate({ left: 0, right: 160, top: 0, bottom: 24 });
  }

  initializeSceneResourceAndHudTemplate(invalidate: InvalidateTiles): void {
    this.game.background.active = 0;
    this.loadSceneResourceAndResetViewport(6, invalidate);
    this.buildHudTileTemplate(invalidate);
  }

  prepareStageBackdrop(invalidate: InvalidateTiles): void {
    this.loadSceneResourceAndResetViewport(6, invalidate);
    this.game.background.titleTileCount = 0;
    this.game.background.backgroundProcessingMode = 0;
  }

  updateStageNumberPanels(): void {
    const player = this.game.session.activePlayerOrdinal;
    const destination = requiredAt(STAGE_PANEL_DESTINATIONS, player);
    const other = requiredAt(STAGE_PANEL_DESTINATIONS, player + 1);

    this.game.renderer.primaryTiles[destination] = (this.game.session.active.stageOnes - 47) & 255;
    const tens = (this.game.session.active.stageTens - 48) & BYTE_MASK;

    this.game.renderer.primaryTiles[destination - 1] = (tens + Number(tens !== 0)) & 255;
    this.game.renderer.primaryTiles[other - 1] = 0;
    this.game.renderer.primaryTiles[other] = 0;
  }

  prepareStageStartMessage(invalidate: InvalidateTiles): boolean {
    if (this.game.session.mode.kind === 'attract') {
      return false;
    }

    this.updateStageNumberPanels();
    this.game.hud.stageLabelOnes = this.game.session.active.stageOnes & 255;
    const tens = this.game.session.active.stageTens;

    this.game.hud.stageLabelTens = (tens - Number(tens < 49)) & 255;
    drawEncodedTileText(this.game, TILE_TEXT.stageStart, 415, invalidate);

    return true;
  }

  prepareTitleTilePlanes(): void {
    this.game.renderer.rendererPhaseAndFlags = 16;
    this.game.renderer.paletteBackground = this.game.scenes.introBackground;
    this.game.renderer.overlayTiles.set(this.game.scenes.introColors);

    this.game.renderer.tilePlane = 0;
    this.game.renderer.rendererFlags = 59;
    this.game.renderer.rendererModeFlags = 128;
    this.game.renderer.setCurrentRectangle({ left: 0, right: 160, top: 0, bottom: 200 });

    if (this.game.renderer.hardwareProfile !== 253) {
      this.game.audio.soundSequence = SoundSequence.Music;
    }
  }
}
