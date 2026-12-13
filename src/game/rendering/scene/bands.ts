import { BYTE_HIGH_BIT, requiredAt } from '../../encoding.js';

import type { GameComponents } from '../../components.js';
import type { SceneContinuation } from './frame.js';

export class BackgroundBands implements SceneContinuation {
  private next: () => void = () => this.rebuildBackgroundBandConfiguration();
  private firstTransitionBeforeSecond = true;
  constructor(readonly game: GameComponents) {}
  advance(): void {
    this.next();
  }

  resetSceneContinuation(): void {
    this.game.renderer.bandBottom = 255;
    this.game.renderer.restoredBandEnd = 0;
    this.next = () => this.rebuildBackgroundBandConfiguration();
  }

  restoreRendererBoundsAndContinuation(): void {
    this.game.renderer.bandBottom = this.game.renderer.initialBandEnd & 255;
    this.next = () => this.selectFirstBackgroundBand();
    this.game.renderGeometry.restoreSceneRendererConfiguration();
  }

  private setOverlayHeight(height: number): void {
    requiredAt(this.game.renderer.regions, 4).y = height & 255;
    requiredAt(this.game.renderer.regions, 5).y = height & 255;
    requiredAt(this.game.renderer.regions, 6).y = height & 255;
    requiredAt(this.game.renderer.regions, 7).y = height & 255;
  }

  selectFirstBackgroundBand(): void {
    const state = this.game;

    this.game.renderer.rendererActiveRegions = requiredAt(state.renderer.derivedMasks, 1) & 255;

    for (let cell = 0; cell < 4; cell++) {
      this.game.renderer.primaryTiles[1020 + cell] =
        requiredAt(this.game.renderer.ownerCells, 14 + cell).tile & 255;
    }

    state.renderer.bandBottom = state.renderer.firstBandEnd & 255;
    this.setOverlayHeight(101);
    this.next = this.firstTransitionBeforeSecond
      ? () => this.selectFirstBackgroundTransition()
      : () => this.selectSecondBackgroundBand();
  }

  selectSecondBackgroundBand(): void {
    const state = this.game;

    this.game.renderer.rendererActiveRegions = requiredAt(state.renderer.derivedMasks, 2) & 255;

    for (let cell = 0; cell < 4; cell++) {
      this.game.renderer.primaryTiles[1020 + cell] =
        requiredAt(this.game.renderer.ownerCells, 18 + cell).tile & 255;
      requiredAt(this.game.renderer.regions, (8 + cell * 2) / 2).x =
        requiredAt(this.game.renderer.derivedX, 8 + cell) & 255;
    }

    state.renderer.bandBottom = state.renderer.secondBandEnd & 255;

    for (let action = 0; action < 4; action++) {
      this.game.renderer.spriteChoices[4 + action] = requiredAt(
        this.game.renderer.spriteActions,
        4 + action,
      );
    }

    this.setOverlayHeight(143);
    this.next = this.firstTransitionBeforeSecond
      ? () => this.selectSecondBackgroundTransition()
      : () => this.selectFirstBackgroundTransition();
  }

  selectThirdBackgroundBand(): void {
    const state = this.game;

    this.game.renderer.rendererActiveRegions = requiredAt(state.renderer.derivedMasks, 3) & 255;

    for (let cell = 0; cell < 4; cell++) {
      this.game.renderer.primaryTiles[1020 + cell] =
        requiredAt(this.game.renderer.ownerCells, 22 + cell).tile & 255;
    }

    state.renderer.bandBottom = state.renderer.thirdBandEnd & 255;
    this.setOverlayHeight(185);
    this.next = this.firstTransitionBeforeSecond
      ? () => this.rebuildBackgroundBandConfiguration()
      : () => this.selectSecondBackgroundTransition();
  }

  selectFirstBackgroundTransition(): void {
    const state = this.game;

    for (let cell = 0; cell < 3; cell++) {
      this.game.renderer.primaryTiles[1017 + cell] =
        requiredAt(this.game.renderer.ownerCells, 4 + cell).tile & 255;
      requiredAt(this.game.renderer.regions, 1 + cell).y = state.renderer.secondBandHeight & 255;
    }

    state.renderer.bandBottom = state.renderer.firstTransitionEnd & 255;
    this.next = this.firstTransitionBeforeSecond
      ? () => this.selectSecondBackgroundBand()
      : () => this.selectThirdBackgroundBand();
  }

  selectSecondBackgroundTransition(): void {
    const state = this.game;

    for (let cell = 0; cell < 3; cell++) {
      this.game.renderer.primaryTiles[1017 + cell] =
        requiredAt(this.game.renderer.ownerCells, 7 + cell).tile & 255;
      requiredAt(this.game.renderer.regions, 1 + cell).y = state.renderer.thirdBandHeight & 255;
    }

    state.renderer.bandBottom = state.renderer.secondTransitionEnd & 255;
    this.next = this.firstTransitionBeforeSecond
      ? () => this.selectThirdBackgroundBand()
      : () => this.rebuildBackgroundBandConfiguration();
  }

  rebuildBackgroundBandConfiguration(): void {
    const state = this.game;

    state.renderer.rendererModeFlags = (state.renderer.sceneMode | 4) & 255;
    const phase = state.renderer.rendererPhaseAndFlags & 248;

    state.renderer.rendererPhaseAndFlags =
      (!(state.renderer.rendererResponseCount & BYTE_HIGH_BIT) &&
      (phase | state.renderer.rendererResponsePhase) !== 0
        ? phase | state.renderer.rendererResponsePhase
        : phase) & 255;

    if (!(requiredAt(state.renderer.ownerCells, 10).savedOwner & BYTE_HIGH_BIT)) {
      state.renderer.spriteChoices[4] = requiredAt(state.renderer.spriteActions, 0);
      state.renderer.spriteChoices[5] = requiredAt(state.renderer.spriteActions, 1);
    }

    if (!(requiredAt(state.renderer.ownerCells, 12).savedOwner & BYTE_HIGH_BIT)) {
      state.renderer.spriteChoices[6] = requiredAt(state.renderer.spriteActions, 2);
      state.renderer.spriteChoices[7] = requiredAt(state.renderer.spriteActions, 3);
    }

    state.background.advanceSceneScrollAndTileCache();
    state.renderGeometry.prepareSceneRendererFlagsAndDerivedPositions();
    const height = state.renderer.baseHeight;

    state.renderer.thirdBandHeight = (height - 42) & 255;
    state.renderer.secondBandHeight = (height - 84) & 255;
    state.renderer.firstBandHeight = (height - 126) & 255;
    this.firstTransitionBeforeSecond = state.renderer.firstBandHeight < 101;
    state.renderer.restoredBandEnd = 81;
    state.renderer.initialBandEnd = 100;

    if (this.firstTransitionBeforeSecond) {
      state.renderer.firstBandEnd = (state.renderer.secondBandHeight - 1) & 255;
      state.renderer.firstTransitionEnd = 142;
      state.renderer.secondBandEnd = (state.renderer.thirdBandHeight - 1) & 255;
      state.renderer.secondTransitionEnd = 184;
      state.renderer.thirdBandEnd = 255;
    } else {
      state.renderer.firstBandEnd = 142;
      state.renderer.secondBandEnd = (state.renderer.secondBandHeight - 1) & 255;
      state.renderer.firstTransitionEnd = 184;
      state.renderer.thirdBandEnd = (state.renderer.thirdBandHeight - 1) & 255;
      state.renderer.secondTransitionEnd = 255;
    }

    for (let region = 1; region <= 3; region++) {
      requiredAt(state.renderer.regions, region).x =
        (state.renderer.bandX + (region - 1) * 24) & 255;
      requiredAt(state.renderer.regions, region).y = state.renderer.firstBandHeight & 255;
    }

    for (let region = 4; region < 8; region++) {
      requiredAt(state.renderer.regions, region).x = requiredAt(
        state.renderer.derivedX,
        region - 4,
      );
      requiredAt(state.renderer.regions, region).y = 59;
      this.game.renderer.primaryTiles[1016 + region] =
        requiredAt(this.game.renderer.ownerCells, 6 + region).tile & 255;
    }

    for (let tile = 0; tile < 4; tile++) {
      this.game.renderer.primaryTiles[1016 + tile] =
        requiredAt(state.renderer.ownerCells, tile).tile & 255;
    }

    requiredAt(state.renderer.regions, 0 / 2).x = state.renderer.firstBandX & 255;
    requiredAt(state.renderer.regions, 0 / 2).y = state.renderer.firstBandY & 255;
    state.renderer.rendererActiveRegions = requiredAt(state.renderer.derivedMasks, 0) & 255;
    state.renderer.bandBottom = state.renderer.restoredBandEnd & 255;
    this.next = () => this.restoreRendererBoundsAndContinuation();
  }

  resetSceneRendererState(): void {
    this.game.renderer.tilePlane = this.game.renderer.tilePlane & 252 & 255;
    this.game.renderer.rendererModeFlags = 84;
    this.game.input.pollingParameterA = 0;
    this.game.input.pollingParameterB = 0;
    this.game.renderer.rendererActiveRegions = 0;
    this.game.renderer.wideRegions = 0;
    this.game.renderer.regionParameter = 0;
    this.game.renderer.paletteParameter = 0;
    this.game.renderer.rendererControl = 255;
    this.game.renderer.rendererDirtyRegions = 255;
    this.game.renderer.regionParameter = 255;
    this.game.renderer.regionCount = 10;
  }
}
