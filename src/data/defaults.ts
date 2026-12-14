/** Independently owned starting values; script and content references are installed by their components. */
import type { GameComponents } from '../game/components.js';
import { Facing } from '../game/game-rules.js';

interface ComponentDefaults {
  renderer: Pick<
    GameComponents['renderer'],
    | 'spriteActions'
    | 'pendingBounds'
    | 'flushBounds'
    | 'videoMode'
    | 'clipLeft'
    | 'clipRight'
    | 'clipTop'
    | 'clipBottom'
    | 'rendererResponseCount'
    | 'rendererResponsePhase'
    | 'rendererCombinedPhase'
    | 'sceneCallbackFlag'
    | 'rendererFlags'
    | 'rendererActiveRegions'
    | 'rendererDirtyRegions'
    | 'rendererControl'
    | 'rendererPhaseAndFlags'
    | 'ownerCells'
    | 'entityViews'
    | 'drawOrder'
    | 'regions'
    | 'rowAddresses'
    | 'palettes'
    | 'tileColorModes'
    | 'sceneParameter'
    | 'backgroundColor'
    | 'foregroundColorA'
    | 'foregroundColorB'
    | 'configurationCountdown'
    | 'bandBottom'
    | 'renderParameter'
    | 'regionParameter'
    | 'wideRegions'
    | 'overlayParameter'
    | 'paletteBackground'
    | 'paletteForegroundA'
    | 'paletteForegroundB'
    | 'paletteParameter'
    | 'regionCount'
    | 'tilePlane'
    | 'tileLine'
    | 'firstTileColumn'
    | 'lastTileColumn'
    | 'regionWidth'
    | 'regionHeight'
    | 'requestedRegions'
    | 'currentRegionMask'
    | 'regionLeft'
    | 'regionRight'
    | 'regionTop'
    | 'regionBottom'
    | 'cacheMode'
    | 'leftByteOffset'
    | 'egaLeftByteOffset'
    | 'savedPhase'
    | 'baseHeight'
    | 'firstBandHeight'
    | 'secondBandHeight'
    | 'thirdBandHeight'
    | 'bandX'
    | 'firstBandX'
    | 'firstBandY'
    | 'framePulse'
    | 'copyBottom'
    | 'copyTop'
    | 'initialBandEnd'
    | 'firstBandEnd'
    | 'secondBandEnd'
    | 'thirdBandEnd'
    | 'restoredBandEnd'
    | 'firstTransitionEnd'
    | 'secondTransitionEnd'
    | 'colorRow'
    | 'tileRow'
    | 'destinationRow'
    | 'rectangleWords'
    | 'rectangleWidth'
    | 'paletteRow'
    | 'monoPalette'
    | 'derivedX'
    | 'derivedMasks'
    | 'spriteChoices'
    | 'monoColors'
    | 'defaultForegroundColor'
    | 'adapterParameterA'
    | 'adapterParameterB'
  >;
}

export const COMPONENT_DEFAULTS = {
  renderer: {
    spriteActions: [0, 0, 0, 0, 0, 0, 0, 0],
    pendingBounds: { left: 0, right: 160, top: 0, bottom: 200 },
    flushBounds: { left: 0, right: 0, top: 0, bottom: 0 },
    videoMode: 0,
    clipLeft: 0,
    clipRight: 0,
    clipTop: 0,
    clipBottom: 0,
    rendererResponseCount: 0,
    rendererResponsePhase: 0,
    rendererCombinedPhase: 0,
    sceneCallbackFlag: 0,
    rendererFlags: 0,
    rendererActiveRegions: 0,
    rendererDirtyRegions: 0,
    rendererControl: 0,
    rendererPhaseAndFlags: 0,
    ownerCells: [
      { savedOffset: 0, savedOwner: 0, owner: 0, offset: 0, tile: 0 },
      { savedOffset: 0, savedOwner: 0, owner: 0, offset: 0, tile: 0 },
      { savedOffset: 0, savedOwner: 0, owner: 0, offset: 0, tile: 0 },
      { savedOffset: 0, savedOwner: 0, owner: 0, offset: 0, tile: 0 },
      { savedOffset: 0, savedOwner: 0, owner: 0, offset: 0, tile: 0 },
      { savedOffset: 0, savedOwner: 0, owner: 0, offset: 0, tile: 0 },
      { savedOffset: 0, savedOwner: 0, owner: 0, offset: 0, tile: 0 },
      { savedOffset: 0, savedOwner: 0, owner: 0, offset: 0, tile: 0 },
      { savedOffset: 0, savedOwner: 0, owner: 0, offset: 0, tile: 0 },
      { savedOffset: 0, savedOwner: 0, owner: 0, offset: 0, tile: 0 },
      { savedOffset: 0, savedOwner: 0, owner: 0, offset: 0, tile: 0 },
      { savedOffset: 0, savedOwner: 0, owner: 0, offset: 0, tile: 0 },
      { savedOffset: 0, savedOwner: 0, owner: 0, offset: 0, tile: 0 },
      { savedOffset: 0, savedOwner: 0, owner: 0, offset: 0, tile: 0 },
      { savedOffset: 0, savedOwner: 0, owner: 0, offset: 0, tile: 0 },
      { savedOffset: 0, savedOwner: 0, owner: 0, offset: 0, tile: 0 },
      { savedOffset: 0, savedOwner: 0, owner: 0, offset: 0, tile: 0 },
      { savedOffset: 0, savedOwner: 0, owner: 0, offset: 0, tile: 0 },
      { savedOffset: 0, savedOwner: 0, owner: 0, offset: 0, tile: 0 },
      { savedOffset: 0, savedOwner: 0, owner: 0, offset: 0, tile: 0 },
      { savedOffset: 0, savedOwner: 0, owner: 0, offset: 0, tile: 0 },
      { savedOffset: 0, savedOwner: 0, owner: 0, offset: 0, tile: 0 },
      { savedOffset: 0, savedOwner: 0, owner: 0, offset: 0, tile: 0 },
      { savedOffset: 0, savedOwner: 0, owner: 0, offset: 0, tile: 0 },
      { savedOffset: 0, savedOwner: 0, owner: 0, offset: 0, tile: 0 },
      { savedOffset: 0, savedOwner: 0, owner: 0, offset: 0, tile: 0 },
    ],
    entityViews: [
      {
        originCorrection: 6,
        left: 255,
        right: 0,
        top: 255,
        bottom: 0,
        previousRole: 0,
        previousProjectedX: 0,
        previousY: 0,
        previousFacing: Facing.Right,
        frame: 0,
        dirty: 0,
        dirtyLeft: 0,
        dirtyRight: 0,
        dirtyTop: 0,
        dirtyBottom: 0,
      },
      {
        originCorrection: 0,
        left: 255,
        right: 0,
        top: 255,
        bottom: 0,
        previousRole: 0,
        previousProjectedX: 0,
        previousY: 0,
        previousFacing: Facing.Right,
        frame: 0,
        dirty: 0,
        dirtyLeft: 0,
        dirtyRight: 0,
        dirtyTop: 0,
        dirtyBottom: 0,
      },
      {
        originCorrection: 0,
        left: 255,
        right: 0,
        top: 255,
        bottom: 0,
        previousRole: 0,
        previousProjectedX: 0,
        previousY: 0,
        previousFacing: Facing.Right,
        frame: 0,
        dirty: 0,
        dirtyLeft: 0,
        dirtyRight: 0,
        dirtyTop: 0,
        dirtyBottom: 0,
      },
      {
        originCorrection: 0,
        left: 255,
        right: 0,
        top: 255,
        bottom: 0,
        previousRole: 0,
        previousProjectedX: 0,
        previousY: 0,
        previousFacing: Facing.Right,
        frame: 0,
        dirty: 0,
        dirtyLeft: 0,
        dirtyRight: 0,
        dirtyTop: 0,
        dirtyBottom: 0,
      },
      {
        originCorrection: 0,
        left: 255,
        right: 0,
        top: 255,
        bottom: 0,
        previousRole: 0,
        previousProjectedX: 0,
        previousY: 0,
        previousFacing: Facing.Right,
        frame: 0,
        dirty: 0,
        dirtyLeft: 0,
        dirtyRight: 0,
        dirtyTop: 0,
        dirtyBottom: 0,
      },
    ],
    drawOrder: [4, 0, 1, 2, 3],
    regions: [
      { x: 0, y: 0 },
      { x: 0, y: 0 },
      { x: 0, y: 0 },
      { x: 0, y: 0 },
      { x: 0, y: 0 },
      { x: 0, y: 0 },
      { x: 0, y: 0 },
      { x: 0, y: 0 },
    ],
    rowAddresses: [
      0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0,
      0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0,
      0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0,
      0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0,
      0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0,
      0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0,
      0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0,
    ],
    palettes: [
      0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0,
      0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0,
      0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0,
      0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0,
      0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0,
      0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0,
      0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0,
      0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0,
      0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0,
      0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0,
      0, 0, 0, 0, 0, 0, 0, 0, 0, 0,
    ],
    tileColorModes: [
      0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0,
      0, 0, 0, 0, 0, 0, 0, 0, 0,
    ],
    sceneParameter: 0,
    backgroundColor: 0,
    foregroundColorA: 0,
    foregroundColorB: 0,
    configurationCountdown: 0,
    bandBottom: 0,
    renderParameter: 0,
    regionParameter: 0,
    wideRegions: 0,
    overlayParameter: 0,
    paletteBackground: 0,
    paletteForegroundA: 0,
    paletteForegroundB: 0,
    paletteParameter: 0,
    regionCount: 0,
    tilePlane: 0,
    tileLine: 0,
    firstTileColumn: 0,
    lastTileColumn: 0,
    regionWidth: 0,
    regionHeight: 0,
    requestedRegions: 0,
    currentRegionMask: 0,
    regionLeft: 0,
    regionRight: 0,
    regionTop: 0,
    regionBottom: 0,
    cacheMode: 0,
    leftByteOffset: 0,
    egaLeftByteOffset: 0,
    savedPhase: 255,
    baseHeight: 0,
    firstBandHeight: 0,
    secondBandHeight: 0,
    thirdBandHeight: 0,
    bandX: 0,
    firstBandX: 0,
    firstBandY: 0,
    framePulse: 0,
    copyBottom: 0,
    copyTop: 0,
    initialBandEnd: 0,
    firstBandEnd: 0,
    secondBandEnd: 0,
    thirdBandEnd: 0,
    restoredBandEnd: 0,
    firstTransitionEnd: 0,
    secondTransitionEnd: 0,
    colorRow: 0,
    tileRow: 0,
    destinationRow: 0,
    rectangleWords: 0,
    rectangleWidth: 0,
    paletteRow: 0,
    monoPalette: 0,
    derivedX: [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0],
    derivedMasks: [0, 0, 0, 0],
    spriteChoices: [0, 0, 0, 0, 0, 0, 0, 0],
    monoColors: [0, 0, 0, 0, 0, 0, 0, 0],
    defaultForegroundColor: 0,
    adapterParameterA: 0,
    adapterParameterB: 0,
  },
} satisfies ComponentDefaults;
export function initializeComponentDefaults(game: GameComponents): void {
  Object.assign(game.renderer, structuredClone(COMPONENT_DEFAULTS.renderer));
}
