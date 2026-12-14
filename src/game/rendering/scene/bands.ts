import { BYTE_HIGH_BIT, BYTE_MASK, requiredAt } from '../../encoding.js';

import type { GameComponents } from '../../components.js';
import type { SceneContinuation } from './frame.js';

/**
 * The street is composed in three horizontal bands of the playfield. Each update of the scene
 * runs one step: rebuild the layout, restore the renderer, then enter the bands and the two
 * transitions between them, which is where the compositor draws what it has gathered.
 */
type BandStep =
  | 'rebuild'
  | 'restore'
  | 'first-band'
  | 'second-band'
  | 'third-band'
  | 'first-transition'
  | 'second-transition';

/** The order of the band steps when the first transition comes before the second band. */
const TRANSITION_FIRST_ORDER: readonly BandStep[] = [
  'first-band',
  'first-transition',
  'second-band',
  'second-transition',
  'third-band',
];
/** The order when the second band comes first and the transitions follow it. */
const BAND_FIRST_ORDER: readonly BandStep[] = [
  'first-band',
  'second-band',
  'first-transition',
  'third-band',
  'second-transition',
];

/** Rows above the first band, where the HUD lives, and the height of one band. */
const BAND_HEIGHT = 42;
const FIRST_BAND_LIMIT = 101;
const FIRST_TRANSITION_END_IF_FIRST = 142;
const SECOND_TRANSITION_END_IF_FIRST = 184;
const RESTORED_BAND_END = 81;
const INITIAL_BAND_END = 100;
const LAST_BAND_END = 255;
const FIRST_BAND_REGION_Y = 101;
const SECOND_BAND_REGION_Y = 143;
const THIRD_BAND_REGION_Y = 185;
const PROP_REGION_Y = 59;
/** The last tile row holds the live glyph-255 edge mask and the owner tiles of the bands. */
const LIVE_TILE_CELL = 1016;
const BAND_TILE_CELL = 1020;
const TRANSITION_TILE_CELL = 1017;
const REGION_ROW_COUNT = 3;
const BAND_TILE_COUNT = 4;

/** Bytes mark "none" with the high bit; the response count and saved owners are such bytes. */
function isClear(value: number): boolean {
  return (value & BYTE_HIGH_BIT) === 0;
}

export class BackgroundBands implements SceneContinuation {
  private step: BandStep = 'rebuild';
  private firstTransitionBeforeSecond = true;
  constructor(readonly game: GameComponents) {}
  advance(): void {
    switch (this.step) {
      case 'rebuild':
        this.rebuildBackgroundBandConfiguration();
        break;
      case 'restore':
        this.restoreRendererBoundsAndContinuation();
        break;
      case 'first-band':
        this.selectFirstBackgroundBand();
        break;
      case 'second-band':
        this.selectSecondBackgroundBand();
        break;
      case 'third-band':
        this.selectThirdBackgroundBand();
        break;
      case 'first-transition':
        this.selectFirstBackgroundTransition();
        break;
      case 'second-transition':
        this.selectSecondBackgroundTransition();
        break;
    }
  }

  resetSceneContinuation(): void {
    this.game.renderer.bandBottom = 255;
    this.game.renderer.restoredBandEnd = 0;
    this.step = 'rebuild';
  }

  /** The step that follows `step` in this update's band order; the last one rebuilds. */
  private stepAfter(step: BandStep): BandStep {
    const order = this.firstTransitionBeforeSecond ? TRANSITION_FIRST_ORDER : BAND_FIRST_ORDER;

    return order[order.indexOf(step) + 1] ?? 'rebuild';
  }

  restoreRendererBoundsAndContinuation(): void {
    this.game.renderer.bandBottom = this.game.renderer.initialBandEnd;
    this.step = 'first-band';
    this.game.renderGeometry.restoreSceneRendererConfiguration();
  }

  private setOverlayHeight(height: number): void {
    const { regions } = this.game.renderer;

    for (let region = 4; region < 8; region++) {
      requiredAt(regions, region).y = height;
    }
  }

  private setBandTiles(firstOwner: number): void {
    const { primaryTiles, ownerCells } = this.game.renderer;

    for (let cell = 0; cell < BAND_TILE_COUNT; cell++) {
      primaryTiles[BAND_TILE_CELL + cell] = requiredAt(ownerCells, firstOwner + cell).tile;
    }
  }

  private setTransitionTiles(firstOwner: number, regionY: number): void {
    const { primaryTiles, ownerCells, regions } = this.game.renderer;

    for (let cell = 0; cell < REGION_ROW_COUNT; cell++) {
      primaryTiles[TRANSITION_TILE_CELL + cell] = requiredAt(ownerCells, firstOwner + cell).tile;
      requiredAt(regions, 1 + cell).y = regionY;
    }
  }

  selectFirstBackgroundBand(): void {
    const { renderer } = this.game;

    renderer.rendererActiveRegions = requiredAt(renderer.derivedMasks, 1);
    this.setBandTiles(14);
    renderer.bandBottom = renderer.firstBandEnd;
    this.setOverlayHeight(FIRST_BAND_REGION_Y);
    this.step = this.stepAfter('first-band');
  }

  selectSecondBackgroundBand(): void {
    const { renderer } = this.game;

    renderer.rendererActiveRegions = requiredAt(renderer.derivedMasks, 2);
    this.setBandTiles(18);

    for (let cell = 0; cell < BAND_TILE_COUNT; cell++) {
      requiredAt(renderer.regions, 4 + cell).x = requiredAt(renderer.derivedX, 8 + cell);
    }

    renderer.bandBottom = renderer.secondBandEnd;

    for (let action = 4; action < 8; action++) {
      renderer.spriteChoices[action] = requiredAt(renderer.spriteActions, action);
    }

    this.setOverlayHeight(SECOND_BAND_REGION_Y);
    this.step = this.stepAfter('second-band');
  }

  selectThirdBackgroundBand(): void {
    const { renderer } = this.game;

    renderer.rendererActiveRegions = requiredAt(renderer.derivedMasks, 3);
    this.setBandTiles(22);
    renderer.bandBottom = renderer.thirdBandEnd;
    this.setOverlayHeight(THIRD_BAND_REGION_Y);
    this.step = this.stepAfter('third-band');
  }

  selectFirstBackgroundTransition(): void {
    const { renderer } = this.game;

    this.setTransitionTiles(4, renderer.secondBandHeight);
    renderer.bandBottom = renderer.firstTransitionEnd;
    this.step = this.stepAfter('first-transition');
  }

  selectSecondBackgroundTransition(): void {
    const { renderer } = this.game;

    this.setTransitionTiles(7, renderer.thirdBandHeight);
    renderer.bandBottom = renderer.secondTransitionEnd;
    this.step = this.stepAfter('second-transition');
  }

  rebuildBackgroundBandConfiguration(): void {
    const state = this.game;
    const { renderer } = state;
    const phase = renderer.rendererPhaseAndFlags & 248;

    renderer.rendererPhaseAndFlags =
      isClear(renderer.rendererResponseCount) && (phase | renderer.rendererResponsePhase) !== 0
        ? phase | renderer.rendererResponsePhase
        : phase;

    if (isClear(requiredAt(renderer.ownerCells, 10).savedOwner)) {
      renderer.spriteChoices[4] = requiredAt(renderer.spriteActions, 0);
      renderer.spriteChoices[5] = requiredAt(renderer.spriteActions, 1);
    }

    if (isClear(requiredAt(renderer.ownerCells, 12).savedOwner)) {
      renderer.spriteChoices[6] = requiredAt(renderer.spriteActions, 2);
      renderer.spriteChoices[7] = requiredAt(renderer.spriteActions, 3);
    }

    state.background.advanceCamera();
    state.renderGeometry.prepareSceneRendererFlagsAndDerivedPositions();
    const height = renderer.baseHeight;

    // The band heights are rows in a byte and wrap when the base height is low.
    renderer.thirdBandHeight = (height - BAND_HEIGHT) & BYTE_MASK;
    renderer.secondBandHeight = (height - 2 * BAND_HEIGHT) & BYTE_MASK;
    renderer.firstBandHeight = (height - 3 * BAND_HEIGHT) & BYTE_MASK;
    this.firstTransitionBeforeSecond = renderer.firstBandHeight < FIRST_BAND_LIMIT;
    renderer.restoredBandEnd = RESTORED_BAND_END;
    renderer.initialBandEnd = INITIAL_BAND_END;

    if (this.firstTransitionBeforeSecond) {
      renderer.firstBandEnd = (renderer.secondBandHeight - 1) & BYTE_MASK;
      renderer.firstTransitionEnd = FIRST_TRANSITION_END_IF_FIRST;
      renderer.secondBandEnd = (renderer.thirdBandHeight - 1) & BYTE_MASK;
      renderer.secondTransitionEnd = SECOND_TRANSITION_END_IF_FIRST;
      renderer.thirdBandEnd = LAST_BAND_END;
    } else {
      renderer.firstBandEnd = FIRST_TRANSITION_END_IF_FIRST;
      renderer.secondBandEnd = (renderer.secondBandHeight - 1) & BYTE_MASK;
      renderer.firstTransitionEnd = SECOND_TRANSITION_END_IF_FIRST;
      renderer.thirdBandEnd = (renderer.thirdBandHeight - 1) & BYTE_MASK;
      renderer.secondTransitionEnd = LAST_BAND_END;
    }

    for (let region = 1; region <= 3; region++) {
      const place = requiredAt(renderer.regions, region);

      place.x = (renderer.bandX + (region - 1) * 24) & BYTE_MASK;
      place.y = renderer.firstBandHeight;
    }

    for (let region = 4; region < 8; region++) {
      const place = requiredAt(renderer.regions, region);

      place.x = requiredAt(renderer.derivedX, region - 4);
      place.y = PROP_REGION_Y;
      renderer.primaryTiles[LIVE_TILE_CELL + region] = requiredAt(
        renderer.ownerCells,
        6 + region,
      ).tile;
    }

    for (let tile = 0; tile < BAND_TILE_COUNT; tile++) {
      renderer.primaryTiles[LIVE_TILE_CELL + tile] = requiredAt(renderer.ownerCells, tile).tile;
    }

    const anchor = requiredAt(renderer.regions, 0);

    anchor.x = renderer.firstBandX;
    anchor.y = renderer.firstBandY;
    renderer.rendererActiveRegions = requiredAt(renderer.derivedMasks, 0);
    renderer.bandBottom = renderer.restoredBandEnd;
    this.step = 'restore';
  }

  resetSceneRendererState(): void {
    const { renderer } = this.game;

    renderer.tilePlane &= 252;
    this.game.input.pollingParameterA = 0;
    this.game.input.pollingParameterB = 0;
    renderer.rendererActiveRegions = 0;
    renderer.wideRegions = 0;
    renderer.regionParameter = 255;
    renderer.paletteParameter = 0;
    renderer.rendererControl = 255;
    renderer.rendererDirtyRegions = 255;
    renderer.regionCount = 10;
  }
}
