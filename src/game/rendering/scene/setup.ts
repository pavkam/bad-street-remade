import { tileForStoredCharacter } from '../../../data/font.js';
import { hudInk, hudLayout, playerPanel } from '../../../data/hud-layout.js';
import { screenText } from '../../../data/screen-text.js';
import { requiredAt } from '../../encoding.js';
import { ENTITY_CAPACITY, EntityRole } from '../../game-rules.js';

import type { GameComponents } from '../../components.js';
import {
  DIGIT_CHARACTER_BASE,
  stageLabelCharacters,
  stageNumberDigits,
} from '../../session/stage-number.js';
import { drawScreenText, type InvalidateTiles } from '../tiles.js';

/** SceneSetup owns this subsystem's values and operations. */
export class SceneSetup {
  constructor(readonly game: GameComponents) {}
  /** The renderer's state before the first scene: the polling parameters and the impact render control. */
  resetSceneRendererState(): void {
    this.game.input.pollingParameterA = 0;
    this.game.input.pollingParameterB = 0;
    this.game.renderer.rendererControl = 255;
  }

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
    this.game.camera.stepPixels = 0;
    this.game.renderer.backgroundColor = 6;
    this.resetSceneTileOverlayAttributes();
    this.clearSceneTileViewport(invalidate);
  }

  loadSceneResourceAndResetViewport(color: number, invalidate: InvalidateTiles): void {
    this.game.renderer.street = undefined;
    this.resetAuxiliaryPoolsAndStageLookup();
    this.resetViewportAndSceneTiles(invalidate);
    this.game.camera.resetViewport();
    this.game.stage.encounter.scrollGate = 'scrolling';
    this.game.renderer.paletteForegroundA = 0;
    this.game.renderer.paletteForegroundB = 0;
    this.game.renderer.backgroundColor = color & 255;
    this.invalidateFirstSceneTileRow();
  }

  buildHudTileTemplate(invalidate: InvalidateTiles): void {
    const { primaryTiles, overlayTiles } = this.game.renderer;

    primaryTiles.fill(0, 0, hudLayout.panelCells);
    overlayTiles.fill(hudInk.blank, 0, hudLayout.panelCells);

    for (const label of hudLayout.labels) {
      primaryTiles.set(label.glyphs, label.at);
      overlayTiles.fill(hudInk.text, label.at, label.at + label.glyphs.length);
    }

    invalidate(hudLayout.panel);
  }

  initializeSceneResourceAndHudTemplate(invalidate: InvalidateTiles): void {
    this.loadSceneResourceAndResetViewport(6, invalidate);
    this.buildHudTileTemplate(invalidate);
  }

  prepareStageBackdrop(invalidate: InvalidateTiles): void {
    this.loadSceneResourceAndResetViewport(6, invalidate);
    this.game.camera.requestedPixelsPerUpdate = 0;
  }

  updateStageNumberPanels(): void {
    const panel = playerPanel(this.game.session.activePlayerOrdinal);
    const destination = panel?.stageOnes ?? hudLayout.unassignedIndicator;
    const other = (panel === hudLayout.playerOne ? hudLayout.playerTwo : hudLayout.playerOne)
      .stageOnes;

    const { tens, ones } = stageNumberDigits(this.game.session.active.stageNumber);

    this.game.renderer.primaryTiles[destination] = tileForStoredCharacter(
      ones + DIGIT_CHARACTER_BASE,
    );
    this.game.renderer.primaryTiles[destination - 1] = tens + Number(tens !== 0);
    this.game.renderer.primaryTiles[other - 1] = 0;
    this.game.renderer.primaryTiles[other] = 0;
  }

  prepareStageStartMessage(invalidate: InvalidateTiles): boolean {
    if (this.game.session.mode.kind === 'attract') {
      return false;
    }

    this.updateStageNumberPanels();
    const label = stageLabelCharacters(this.game.session.active.stageNumber);

    this.game.hud.stageLabelOnes = label.ones;
    this.game.hud.stageLabelTens = label.tens;
    drawScreenText(this.game, screenText.stageStart, invalidate);

    return true;
  }
}
