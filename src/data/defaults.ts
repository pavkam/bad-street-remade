/** Independently owned starting values; script and content references are installed by their components. */
import type { GameComponents } from '../game/components.js';
import { ActionMode, Facing } from '../game/game-rules.js';

interface ComponentDefaults {
  entities: Pick<
    GameComponents['entities'],
    | 'boundaryMeasurement'
    | 'items'
    | 'currentEntitySlot'
    | 'playerEntitySlot'
    | 'timeoutPrescaler'
    | 'jumpMomentum'
    | 'linkedCommandBypass'
    | 'laneBaselines'
    | 'framesPending'
    | 'requestedAssetVariant'
    | 'interactionNear'
    | 'interactionFar'
    | 'playerAnchorCorrection'
    | 'verticalPhase'
    | 'rewardThreshold'
    | 'facingSnapshot'
    | 'recovery'
  >;
  background: Pick<
    GameComponents['background'],
    | 'responses'
    | 'cameraScrollStep'
    | 'cameraTilePhase'
    | 'tileScrollProgress'
    | 'worldColumn'
    | 'backgroundStream'
    | 'stageLayoutSelector'
    | 'backgroundProcessingMode'
    | 'columns'
    | 'overlays'
    | 'firstWorldColumn'
    | 'setupEndColumn'
    | 'scrollThreshold'
    | 'accumulatedScroll'
    | 'scrollPaused'
    | 'pendingScroll'
    | 'savedThreshold'
    | 'scrollBoundary'
    | 'titleTileCount'
    | 'savedScrollParameter'
    | 'active'
    | 'layout'
  >;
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
    | 'rendererModeFlags'
    | 'rendererPhaseAndFlags'
    | 'ownerCells'
    | 'entityViews'
    | 'drawOrder'
    | 'regions'
    | 'rowAddresses'
    | 'palettes'
    | 'tileColorModes'
    | 'sceneMode'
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
    | 'tilePlanePage'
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
    | 'savedMode'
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
    | 'tilePixels'
    | 'destinationRow'
    | 'rectangleWords'
    | 'tileBankEnd'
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
  session: Pick<
    GameComponents['session'],
    | 'active'
    | 'alternate'
    | 'mode'
    | 'activePlayerOrdinal'
    | 'savedPlayerCountBeforeDemo'
    | 'timeDigits'
    | 'stageTimerTickCountdown'
    | 'furthestVariant'
    | 'stageEntryDepth'
    | 'attractCountdown'
    | 'menuStageCharacter'
    | 'menuPlayerMarker'
    | 'menuDeviceMarker'
  >;
  input: Pick<
    GameComponents['input'],
    | 'inputDeviceChoice'
    | 'activeLowControls'
    | 'cachedKey'
    | 'players'
    | 'directionConflicts'
    | 'pollingParameterA'
    | 'pollingParameterB'
  >;
  hud: Pick<
    GameComponents['hud'],
    | 'leaderName'
    | 'scoreDigits'
    | 'warningCountdown'
    | 'opponentCountdown'
    | 'opponentSlot'
    | 'previousOpponentSlot'
    | 'opponentPanelStatus'
    | 'playerTurnCharacter'
    | 'stageLabelTens'
    | 'stageLabelOnes'
  >;
  timing: Pick<
    GameComponents['timing'],
    'lastClockTick' | 'elapsedTickAccumulator' | 'gameFrameCounter' | 'waitCountdown'
  >;
  highScores: Pick<
    GameComponents['highScores'],
    | 'highScoreNameCursor'
    | 'nameTarget'
    | 'highScoreEntryTimeout'
    | 'entries'
    | 'blinkCharacter'
    | 'highlightCell'
  >;
}

export const COMPONENT_DEFAULTS = {
  entities: {
    boundaryMeasurement: 0,
    items: [
      {
        side: 0,
        role: 0,
        timeout: 0,
        timeoutTrigger: 0,
        health: 0,
        direction: 0,
        horizontalDelta: 0,
        actionMode: ActionMode.Interruptible,
        x: 0,
        y: 0,
        facing: Facing.Right,
        initialYOrYCopy: 0,
        assetVariant: 0,
        animationFrame: 0,
        descriptorKind: 0,
        xFraction: 0,
        projectedX: 0,
        geometryFrame: 0,
        geometryFacing: Facing.Right,
        renderedFrame: 0,
        linkedSlot: 0,
        linkedState: 0,
        actionLockTicks: 0,
        targetSlot: 0,
        boundaryMode: 0,
        boundaryState: 0,
        motionPhase: 0,
        movingLeft: false,
        motionRate: 0,
        frameSelector: 0,
        framePhase: 0,
        frameDuration: 0,
        frameDurationCopy: 0,
        actionAuxiliary: 0,
        renderMode: 0,
        workspaceCell: 0,
        actionParameter: 0,
        actionCounter: 0,
        previousAssetVariant: 0,
        interactionDescriptor: 0,
        linkedAnchorDelta: 0,
        linkedAnchorX: 0,
        callbackParameter: 0,
        retainedAssetVariant: 0,
        heightSnapshot: 0,
      },
      {
        side: 0,
        role: 0,
        timeout: 0,
        timeoutTrigger: 0,
        health: 0,
        direction: 0,
        horizontalDelta: 0,
        actionMode: ActionMode.Interruptible,
        x: 0,
        y: 0,
        facing: Facing.Right,
        initialYOrYCopy: 0,
        assetVariant: 0,
        animationFrame: 0,
        descriptorKind: 0,
        xFraction: 0,
        projectedX: 0,
        geometryFrame: 0,
        geometryFacing: Facing.Right,
        renderedFrame: 0,
        linkedSlot: 0,
        linkedState: 0,
        actionLockTicks: 0,
        targetSlot: 0,
        boundaryMode: 0,
        boundaryState: 0,
        motionPhase: 0,
        movingLeft: false,
        motionRate: 0,
        frameSelector: 0,
        framePhase: 0,
        frameDuration: 0,
        frameDurationCopy: 0,
        actionAuxiliary: 0,
        renderMode: 0,
        workspaceCell: 0,
        actionParameter: 0,
        actionCounter: 0,
        previousAssetVariant: 0,
        interactionDescriptor: 0,
        linkedAnchorDelta: 0,
        linkedAnchorX: 0,
        callbackParameter: 0,
        retainedAssetVariant: 0,
        heightSnapshot: 0,
      },
      {
        side: 0,
        role: 0,
        timeout: 0,
        timeoutTrigger: 0,
        health: 0,
        direction: 0,
        horizontalDelta: 0,
        actionMode: ActionMode.Interruptible,
        x: 0,
        y: 0,
        facing: Facing.Right,
        initialYOrYCopy: 0,
        assetVariant: 0,
        animationFrame: 0,
        descriptorKind: 0,
        xFraction: 0,
        projectedX: 0,
        geometryFrame: 0,
        geometryFacing: Facing.Right,
        renderedFrame: 0,
        linkedSlot: 0,
        linkedState: 0,
        actionLockTicks: 0,
        targetSlot: 0,
        boundaryMode: 0,
        boundaryState: 0,
        motionPhase: 0,
        movingLeft: false,
        motionRate: 0,
        frameSelector: 0,
        framePhase: 0,
        frameDuration: 0,
        frameDurationCopy: 0,
        actionAuxiliary: 0,
        renderMode: 0,
        workspaceCell: 0,
        actionParameter: 0,
        actionCounter: 0,
        previousAssetVariant: 0,
        interactionDescriptor: 0,
        linkedAnchorDelta: 0,
        linkedAnchorX: 0,
        callbackParameter: 0,
        retainedAssetVariant: 0,
        heightSnapshot: 0,
      },
      {
        side: 0,
        role: 0,
        timeout: 0,
        timeoutTrigger: 0,
        health: 0,
        direction: 0,
        horizontalDelta: 0,
        actionMode: ActionMode.Interruptible,
        x: 0,
        y: 0,
        facing: Facing.Right,
        initialYOrYCopy: 0,
        assetVariant: 0,
        animationFrame: 0,
        descriptorKind: 0,
        xFraction: 0,
        projectedX: 0,
        geometryFrame: 0,
        geometryFacing: Facing.Right,
        renderedFrame: 0,
        linkedSlot: 0,
        linkedState: 0,
        actionLockTicks: 0,
        targetSlot: 0,
        boundaryMode: 0,
        boundaryState: 0,
        motionPhase: 0,
        movingLeft: false,
        motionRate: 0,
        frameSelector: 0,
        framePhase: 0,
        frameDuration: 0,
        frameDurationCopy: 0,
        actionAuxiliary: 0,
        renderMode: 0,
        workspaceCell: 0,
        actionParameter: 0,
        actionCounter: 0,
        previousAssetVariant: 0,
        interactionDescriptor: 0,
        linkedAnchorDelta: 0,
        linkedAnchorX: 0,
        callbackParameter: 0,
        retainedAssetVariant: 0,
        heightSnapshot: 0,
      },
      {
        side: 0,
        role: 0,
        timeout: 0,
        timeoutTrigger: 0,
        health: 0,
        direction: 0,
        horizontalDelta: 0,
        actionMode: ActionMode.Interruptible,
        x: 0,
        y: 0,
        facing: Facing.Right,
        initialYOrYCopy: 0,
        assetVariant: 0,
        animationFrame: 0,
        descriptorKind: 0,
        xFraction: 0,
        projectedX: 0,
        geometryFrame: 0,
        geometryFacing: Facing.Right,
        renderedFrame: 0,
        linkedSlot: 0,
        linkedState: 0,
        actionLockTicks: 0,
        targetSlot: 0,
        boundaryMode: 0,
        boundaryState: 0,
        motionPhase: 0,
        movingLeft: false,
        motionRate: 0,
        frameSelector: 0,
        framePhase: 0,
        frameDuration: 0,
        frameDurationCopy: 0,
        actionAuxiliary: 0,
        renderMode: 0,
        workspaceCell: 0,
        actionParameter: 0,
        actionCounter: 0,
        previousAssetVariant: 0,
        interactionDescriptor: 0,
        linkedAnchorDelta: 0,
        linkedAnchorX: 0,
        callbackParameter: 0,
        retainedAssetVariant: 0,
        heightSnapshot: 0,
      },
    ],
    currentEntitySlot: 0,
    playerEntitySlot: 0,
    timeoutPrescaler: 16,
    jumpMomentum: 0,
    linkedCommandBypass: 0,
    laneBaselines: [0, 0, 0, 0],
    framesPending: 0,
    requestedAssetVariant: 0,
    interactionNear: 0,
    interactionFar: 0,
    playerAnchorCorrection: 0,
    verticalPhase: 0,
    rewardThreshold: 200,
    facingSnapshot: Facing.Right,
    recovery: { x: 0, ticksRemaining: 0 },
  },
  background: {
    responses: [2, 5, 6, 1],
    cameraScrollStep: 0,
    cameraTilePhase: 0,
    tileScrollProgress: 0,
    worldColumn: 0,
    backgroundStream: 0,
    stageLayoutSelector: 0,
    backgroundProcessingMode: 1,
    columns: [
      {
        status: 0,
        delay: 0,
        height: 0,
        sourceCursor: 0,
        destinationCell: 0,
        hold: 0,
        repeat: 0,
        pending: 0,
        source: null,
      },
      {
        status: 0,
        delay: 0,
        height: 0,
        sourceCursor: 0,
        destinationCell: 0,
        hold: 0,
        repeat: 0,
        pending: 0,
        source: null,
      },
      {
        status: 0,
        delay: 0,
        height: 0,
        sourceCursor: 0,
        destinationCell: 0,
        hold: 0,
        repeat: 0,
        pending: 0,
        source: null,
      },
      {
        status: 0,
        delay: 0,
        height: 0,
        sourceCursor: 0,
        destinationCell: 0,
        hold: 0,
        repeat: 0,
        pending: 0,
        source: null,
      },
      {
        status: 0,
        delay: 0,
        height: 0,
        sourceCursor: 0,
        destinationCell: 0,
        hold: 0,
        repeat: 0,
        pending: 0,
        source: null,
      },
      {
        status: 0,
        delay: 0,
        height: 0,
        sourceCursor: 0,
        destinationCell: 0,
        hold: 0,
        repeat: 0,
        pending: 0,
        source: null,
      },
      {
        status: 0,
        delay: 0,
        height: 0,
        sourceCursor: 0,
        destinationCell: 0,
        hold: 0,
        repeat: 0,
        pending: 0,
        source: null,
      },
    ],
    overlays: [
      { status: 0, tileCursor: 0, heightIndex: 0, fill: 0 },
      { status: 0, tileCursor: 0, heightIndex: 0, fill: 0 },
      { status: 0, tileCursor: 0, heightIndex: 0, fill: 0 },
      { status: 0, tileCursor: 0, heightIndex: 0, fill: 0 },
      { status: 0, tileCursor: 0, heightIndex: 0, fill: 0 },
      { status: 0, tileCursor: 0, heightIndex: 0, fill: 0 },
      { status: 0, tileCursor: 0, heightIndex: 0, fill: 0 },
      { status: 0, tileCursor: 0, heightIndex: 0, fill: 0 },
      { status: 0, tileCursor: 0, heightIndex: 0, fill: 0 },
      { status: 0, tileCursor: 0, heightIndex: 0, fill: 0 },
    ],
    firstWorldColumn: 0,
    setupEndColumn: 40,
    scrollThreshold: 0,
    accumulatedScroll: 0,
    scrollPaused: 0,
    pendingScroll: 0,
    savedThreshold: 0,
    scrollBoundary: 0,
    titleTileCount: 0,
    savedScrollParameter: 0,
    active: 0,
    layout: [],
  },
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
    rendererModeFlags: 0,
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
    sceneMode: 0,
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
    tilePlanePage: 0,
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
    savedMode: 255,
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
    tilePixels: 0,
    destinationRow: 0,
    rectangleWords: 0,
    tileBankEnd: 0,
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
  session: {
    active: {
      lives: 0,
      score: [0, 0, 0],
      spawnMemory: [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0],
      variant: 0,
      progress: 0,
      completionCountdown: 0,
      difficulty: 0,
      bonusCounter: 0,
      rewardCounter: 0,
      stageTens: 0,
      stageOnes: 0,
    },
    alternate: {
      lives: 0,
      score: [0, 0, 0],
      spawnMemory: [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0],
      variant: 0,
      progress: 0,
      completionCountdown: 0,
      difficulty: 0,
      bonusCounter: 0,
      rewardCounter: 0,
      stageTens: 0,
      stageOnes: 0,
    },
    mode: { kind: 'attract' },
    activePlayerOrdinal: 0,
    savedPlayerCountBeforeDemo: 0,
    timeDigits: [0, 0, 0],
    stageTimerTickCountdown: 0,
    furthestVariant: 0,
    stageEntryDepth: 0,
    attractCountdown: 0,
    menuStageCharacter: 49,
    menuPlayerMarker: 0,
    menuDeviceMarker: 0,
  },
  input: {
    inputDeviceChoice: 0,
    activeLowControls: 0,
    cachedKey: undefined,
    players: [
      { fireHistory: 0, controls: 0 },
      { fireHistory: 0, controls: 0 },
    ],
    directionConflicts: [0, 0, 0, 255, 0, 0, 0, 255, 0, 0, 0, 255, 255, 255, 255, 255],
    pollingParameterA: 0,
    pollingParameterB: 0,
  },
  hud: {
    leaderName: [84, 79, 80],
    scoreDigits: [0, 0, 0, 0, 0, 0],
    warningCountdown: 0,
    opponentCountdown: 0,
    opponentSlot: 0,
    previousOpponentSlot: 0,
    opponentPanelStatus: 0,
    playerTurnCharacter: 49,
    stageLabelTens: 0,
    stageLabelOnes: 0,
  },
  timing: { lastClockTick: 0, elapsedTickAccumulator: 0, gameFrameCounter: 0, waitCountdown: 0 },
  highScores: {
    highScoreNameCursor: 0,
    nameTarget: { rank: 0, position: 0 },
    highScoreEntryTimeout: 0,
    entries: [
      { score: [0, 152, 32], name: [18, 30, 19] },
      { score: [0, 151, 128], name: [31, 36, 19] },
      { score: [0, 129, 128], name: [19, 32, 24] },
      { score: [0, 129, 96], name: [35, 26, 20] },
      { score: [0, 119, 112], name: [37, 22, 41] },
      { score: [0, 96, 112], name: [35, 18, 42] },
      { score: [0, 96, 16], name: [31, 30, 19] },
      { score: [0, 87, 96], name: [21, 18, 39] },
      { score: [0, 34, 80], name: [19, 36, 19] },
      { score: [0, 23, 48], name: [40, 26, 29] },
      { score: [0, 0, 0], name: [0, 0, 0] },
    ],
    blinkCharacter: 0,
    highlightCell: 0,
  },
} satisfies ComponentDefaults;
export function initializeComponentDefaults(game: GameComponents): void {
  Object.assign(game.entities, structuredClone(COMPONENT_DEFAULTS.entities));
  Object.assign(game.background, structuredClone(COMPONENT_DEFAULTS.background));
  Object.assign(game.renderer, structuredClone(COMPONENT_DEFAULTS.renderer));
  Object.assign(game.session, structuredClone(COMPONENT_DEFAULTS.session));
  Object.assign(game.input, structuredClone(COMPONENT_DEFAULTS.input));
  Object.assign(game.hud, structuredClone(COMPONENT_DEFAULTS.hud));
  Object.assign(game.timing, structuredClone(COMPONENT_DEFAULTS.timing));
  Object.assign(game.highScores, structuredClone(COMPONENT_DEFAULTS.highScores));
}
