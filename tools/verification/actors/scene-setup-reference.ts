import { HUD_TILE_TEMPLATE, STAGE_PANEL_DESTINATIONS } from '../../../data/hud-layout.js';
import { STAGE_ATTACK_ACTIONS } from '../../../data/command-actions.js';
import { TILE_TEXT } from '../../../data/tile-text.js';
import { BYTE_MASK, requiredAt } from '../../encoding.js';
import { ENTITY_CAPACITY, EntityRole, SoundSequence } from '../../game-rules.js';

import type { GameComponents } from '../../components.js';
import { drawEncodedTileText, type InvalidateTiles } from '../tiles.js';

/** SceneSetup owns this subsystem's values and operations. */
export class SceneSetup {
  constructor(readonly game: GameComponents) {}
  loadStageActionLookup(): void {
    const choices = requiredAt(STAGE_ATTACK_ACTIONS, this.game.session.active.variant);

    this.game.entities.stageActionLookup = [...choices];

    this.game.entities.callbackProgressCounter = 0;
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

    this.loadStageActionLookup();
  }

  invalidateFirstSceneTileRow(): void {
    for (let cell = 39; cell >= 0; cell--) {
      this.game.resources.overlayTiles[120 + cell] = 6;
      this.game.resources.primaryTiles[120 + cell] = 255;
    }
  }

  resetSceneTileOverlayAttributes(): void {
    this.game.resources.overlayTiles.fill(7, 184);
  }

  clearSceneTileViewport(invalidate: InvalidateTiles): void {
    this.game.resources.primaryTiles.fill(0, 160, 1000);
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

      this.game.resources.primaryTiles[cell] = tile & 255;
      this.game.resources.overlayTiles[cell] = (tile === 0 ? 1 : 7) & 255;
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

    this.game.resources.primaryTiles[destination] = (this.game.session.active.stageOnes - 47) & 255;
    const tens = (this.game.session.active.stageTens - 48) & BYTE_MASK;

    this.game.resources.primaryTiles[destination - 1] = (tens + Number(tens !== 0)) & 255;
    this.game.resources.primaryTiles[other - 1] = 0;
    this.game.resources.primaryTiles[other] = 0;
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
    this.game.renderer.paletteBackground = this.game.resources.introBackground;
    this.game.resources.overlayTiles.set(this.game.resources.introColors);

    this.game.renderer.tilePlane = 0;
    this.game.renderer.rendererFlags = 59;
    this.game.renderer.rendererModeFlags = 128;
    this.game.renderer.setCurrentRectangle({ left: 0, right: 160, top: 0, bottom: 200 });

    if (this.game.renderer.hardwareProfile !== 253) {
      this.game.audio.soundSequence = SoundSequence.Music;
    }
  }
}
