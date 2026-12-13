/** Extracted from the verified original. Regenerate explicitly with npm run extract:data. */
import type { GameComponents } from '../game/components.js';
import { ActionMode, CallbackStatus, Facing } from '../game/game-rules.js';

interface ComponentDefaults {
  entities: Pick<
    GameComponents['entities'],
    | 'boundaryMeasurement'
    | 'items'
    | 'currentEntitySlot'
    | 'playerEntitySlot'
    | 'timeoutPrescaler'
    | 'callbackProgressCounter'
    | 'linkedCommandBypass'
    | 'scriptBase'
    | 'verticalDelta'
    | 'laneBaselines'
    | 'callbackBanks'
    | 'framesPending'
    | 'requestedAssetVariant'
    | 'interactionNear'
    | 'interactionFar'
    | 'callbackResult'
    | 'playerAnchorCorrection'
    | 'callbackProbeA'
    | 'callbackProbeB'
    | 'verticalPhase'
    | 'rewardProbe'
    | 'facingSnapshot'
    | 'recovery'
    | 'callbackDecision'
    | 'stageActionLookup'
  >;
  background: Pick<
    GameComponents['background'],
    | 'responses'
    | 'cameraScrollStep'
    | 'cameraTilePhase'
    | 'tileScrollProgress'
    | 'worldColumn'
    | 'backgroundStream'
    | 'backgroundDescriptorTable'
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
  >;
  renderer: Pick<
    GameComponents['renderer'],
    | 'workspace'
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
    | 'hardwareProfile'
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
  audio: Pick<
    GameComponents['audio'],
    | 'soundSequence'
    | 'initializedSoundSequence'
    | 'soundEnabled'
    | 'musicEnabled'
    | 'soundTrackHigh'
    | 'soundTrackLow'
    | 'activeSoundTrackCounter'
    | 'speakerVoiceCursor'
    | 'tracks'
    | 'voices'
    | 'synthVoices'
    | 'outputEffectControl'
    | 'outputNoiseControl'
    | 'sequencePriorities'
    | 'currentCommandStream'
    | 'currentPattern'
    | 'currentInstrument'
    | 'modulationControl'
    | 'masterVolume'
    | 'noiseControl'
    | 'envelopeReset'
    | 'modulationParameterA'
    | 'modulationParameterB'
    | 'musicInitialized'
    | 'fadeCounter'
    | 'effectControl'
    | 'tickReload'
    | 'glideHigh'
    | 'glideLow'
    | 'patternBase'
    | 'patternDirectoryLow'
    | 'patternDirectoryHigh'
    | 'outputModulation'
    | 'outputVolume'
    | 'savedPatternBank'
  >;
  input: Pick<
    GameComponents['input'],
    | 'inputDeviceChoice'
    | 'activeLowControls'
    | 'cachedKey'
    | 'lastKeyboardScan'
    | 'demoInputCountdown'
    | 'demoInputMask'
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
  stage: Pick<
    GameComponents['stage'],
    | 'stageScriptCursor'
    | 'localCursor'
    | 'savedReturn'
    | 'blockingSpawn'
    | 'spawnPosition'
    | 'pendingDescriptor'
    | 'progressSnapshot'
    | 'streamMarker'
    | 'finished'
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
    | 'highlightAddress'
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
        aiCommand: 0,
        y: 0,
        facing: Facing.Right,
        initialYOrYCopy: 0,
        assetVariant: 0,
        animationFrame: 0,
        previousCommand: 0,
        descriptorKind: 0,
        scriptCursor: 0,
        interruptedScript: 0,
        returnScript: 0,
        xFraction: 0,
        projectedX: 0,
        geometryFrame: 0,
        geometryFacing: Facing.Right,
        renderedFrame: 0,
        pendingCommand: 0,
        actionTable: 0,
        linkedSlot: 0,
        linkedState: 0,
        requestKind: 0,
        actionLockTicks: 0,
        baseCommand: 0,
        storedLinkedCommand: 0,
        targetSlot: 0,
        callbackMode: 0,
        boundaryState: 0,
        scriptLoopCounter: 0,
        scriptFlags: 0,
        motionPhase: 0,
        motionPacked: 0,
        motionRate: 0,
        frameSelector: 0,
        framePhase: 0,
        frameDuration: 0,
        frameDurationCopy: 0,
        callbackFlagA: CallbackStatus.Enabled,
        callbackFlagB: CallbackStatus.Enabled,
        actionAuxiliary: 0,
        renderMode: 0,
        workspaceCell: 0,
        actionParameter: 0,
        actionCounter: 0,
        commandRefresh: 0,
        previousAssetVariant: 0,
        interactionDescriptor: 0,
        linkedAnchorDelta: 0,
        linkedAnchorX: 0,
        commandInterrupt: 0,
        interruptedCommand: 0,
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
        aiCommand: 0,
        y: 0,
        facing: Facing.Right,
        initialYOrYCopy: 0,
        assetVariant: 0,
        animationFrame: 0,
        previousCommand: 0,
        descriptorKind: 0,
        scriptCursor: 0,
        interruptedScript: 0,
        returnScript: 0,
        xFraction: 0,
        projectedX: 0,
        geometryFrame: 0,
        geometryFacing: Facing.Right,
        renderedFrame: 0,
        pendingCommand: 0,
        actionTable: 0,
        linkedSlot: 0,
        linkedState: 0,
        requestKind: 0,
        actionLockTicks: 0,
        baseCommand: 0,
        storedLinkedCommand: 0,
        targetSlot: 0,
        callbackMode: 0,
        boundaryState: 0,
        scriptLoopCounter: 0,
        scriptFlags: 0,
        motionPhase: 0,
        motionPacked: 0,
        motionRate: 0,
        frameSelector: 0,
        framePhase: 0,
        frameDuration: 0,
        frameDurationCopy: 0,
        callbackFlagA: CallbackStatus.Enabled,
        callbackFlagB: CallbackStatus.Enabled,
        actionAuxiliary: 0,
        renderMode: 0,
        workspaceCell: 0,
        actionParameter: 0,
        actionCounter: 0,
        commandRefresh: 0,
        previousAssetVariant: 0,
        interactionDescriptor: 0,
        linkedAnchorDelta: 0,
        linkedAnchorX: 0,
        commandInterrupt: 0,
        interruptedCommand: 0,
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
        aiCommand: 0,
        y: 0,
        facing: Facing.Right,
        initialYOrYCopy: 0,
        assetVariant: 0,
        animationFrame: 0,
        previousCommand: 0,
        descriptorKind: 0,
        scriptCursor: 0,
        interruptedScript: 0,
        returnScript: 0,
        xFraction: 0,
        projectedX: 0,
        geometryFrame: 0,
        geometryFacing: Facing.Right,
        renderedFrame: 0,
        pendingCommand: 0,
        actionTable: 0,
        linkedSlot: 0,
        linkedState: 0,
        requestKind: 0,
        actionLockTicks: 0,
        baseCommand: 0,
        storedLinkedCommand: 0,
        targetSlot: 0,
        callbackMode: 0,
        boundaryState: 0,
        scriptLoopCounter: 0,
        scriptFlags: 0,
        motionPhase: 0,
        motionPacked: 0,
        motionRate: 0,
        frameSelector: 0,
        framePhase: 0,
        frameDuration: 0,
        frameDurationCopy: 0,
        callbackFlagA: CallbackStatus.Enabled,
        callbackFlagB: CallbackStatus.Enabled,
        actionAuxiliary: 0,
        renderMode: 0,
        workspaceCell: 0,
        actionParameter: 0,
        actionCounter: 0,
        commandRefresh: 0,
        previousAssetVariant: 0,
        interactionDescriptor: 0,
        linkedAnchorDelta: 0,
        linkedAnchorX: 0,
        commandInterrupt: 0,
        interruptedCommand: 0,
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
        aiCommand: 0,
        y: 0,
        facing: Facing.Right,
        initialYOrYCopy: 0,
        assetVariant: 0,
        animationFrame: 0,
        previousCommand: 0,
        descriptorKind: 0,
        scriptCursor: 0,
        interruptedScript: 0,
        returnScript: 0,
        xFraction: 0,
        projectedX: 0,
        geometryFrame: 0,
        geometryFacing: Facing.Right,
        renderedFrame: 0,
        pendingCommand: 0,
        actionTable: 0,
        linkedSlot: 0,
        linkedState: 0,
        requestKind: 0,
        actionLockTicks: 0,
        baseCommand: 0,
        storedLinkedCommand: 0,
        targetSlot: 0,
        callbackMode: 0,
        boundaryState: 0,
        scriptLoopCounter: 0,
        scriptFlags: 0,
        motionPhase: 0,
        motionPacked: 0,
        motionRate: 0,
        frameSelector: 0,
        framePhase: 0,
        frameDuration: 0,
        frameDurationCopy: 0,
        callbackFlagA: CallbackStatus.Enabled,
        callbackFlagB: CallbackStatus.Enabled,
        actionAuxiliary: 0,
        renderMode: 0,
        workspaceCell: 0,
        actionParameter: 0,
        actionCounter: 0,
        commandRefresh: 0,
        previousAssetVariant: 0,
        interactionDescriptor: 0,
        linkedAnchorDelta: 0,
        linkedAnchorX: 0,
        commandInterrupt: 0,
        interruptedCommand: 0,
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
        aiCommand: 0,
        y: 0,
        facing: Facing.Right,
        initialYOrYCopy: 0,
        assetVariant: 0,
        animationFrame: 0,
        previousCommand: 0,
        descriptorKind: 0,
        scriptCursor: 0,
        interruptedScript: 0,
        returnScript: 0,
        xFraction: 0,
        projectedX: 0,
        geometryFrame: 0,
        geometryFacing: Facing.Right,
        renderedFrame: 0,
        pendingCommand: 0,
        actionTable: 0,
        linkedSlot: 0,
        linkedState: 0,
        requestKind: 0,
        actionLockTicks: 0,
        baseCommand: 0,
        storedLinkedCommand: 0,
        targetSlot: 0,
        callbackMode: 0,
        boundaryState: 0,
        scriptLoopCounter: 0,
        scriptFlags: 0,
        motionPhase: 0,
        motionPacked: 0,
        motionRate: 0,
        frameSelector: 0,
        framePhase: 0,
        frameDuration: 0,
        frameDurationCopy: 0,
        callbackFlagA: CallbackStatus.Enabled,
        callbackFlagB: CallbackStatus.Enabled,
        actionAuxiliary: 0,
        renderMode: 0,
        workspaceCell: 0,
        actionParameter: 0,
        actionCounter: 0,
        commandRefresh: 0,
        previousAssetVariant: 0,
        interactionDescriptor: 0,
        linkedAnchorDelta: 0,
        linkedAnchorX: 0,
        commandInterrupt: 0,
        interruptedCommand: 0,
        callbackParameter: 0,
        retainedAssetVariant: 0,
        heightSnapshot: 0,
      },
    ],
    currentEntitySlot: 0,
    playerEntitySlot: 0,
    timeoutPrescaler: 16,
    callbackProgressCounter: 0,
    linkedCommandBypass: 0,
    scriptBase: 0,
    verticalDelta: 0,
    laneBaselines: [0, 0, 0, 0],
    callbackBanks: [
      { token: 0, replacement: 0 },
      { token: 0, replacement: 0 },
      { token: 0, replacement: 0 },
      { token: 0, replacement: 0 },
      { token: 0, replacement: 0 },
      { token: 0, replacement: 0 },
      { token: 0, replacement: 0 },
      { token: 0, replacement: 0 },
      { token: 0, replacement: 0 },
      { token: 0, replacement: 0 },
    ],
    framesPending: 0,
    requestedAssetVariant: 0,
    interactionNear: 0,
    interactionFar: 0,
    callbackResult: 0,
    playerAnchorCorrection: 0,
    callbackProbeA: 1,
    callbackProbeB: 0,
    verticalPhase: 0,
    rewardProbe: 200,
    facingSnapshot: Facing.Right,
    recovery: { x: 0, ticksRemaining: 0 },
    callbackDecision: 0,
    stageActionLookup: [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0],
  },
  background: {
    responses: [2, 5, 6, 1],
    cameraScrollStep: 0,
    cameraTilePhase: 0,
    tileScrollProgress: 0,
    worldColumn: 0,
    backgroundStream: 0,
    backgroundDescriptorTable: 0,
    stageLayoutSelector: 0,
    backgroundProcessingMode: 1,
    columns: [
      {
        initialDestinationLow: 0,
        initialDestinationHigh: 0,
        status: 0,
        delay: 0,
        height: 0,
        sourceCursor: 0,
        destinationCell: 0,
        hold: 0,
        repeat: 0,
        pending: 0,
      },
      {
        initialDestinationLow: 0,
        initialDestinationHigh: 0,
        status: 0,
        delay: 0,
        height: 0,
        sourceCursor: 0,
        destinationCell: 0,
        hold: 0,
        repeat: 0,
        pending: 0,
      },
      {
        initialDestinationLow: 0,
        initialDestinationHigh: 0,
        status: 0,
        delay: 0,
        height: 0,
        sourceCursor: 0,
        destinationCell: 0,
        hold: 0,
        repeat: 0,
        pending: 0,
      },
      {
        initialDestinationLow: 0,
        initialDestinationHigh: 0,
        status: 0,
        delay: 0,
        height: 0,
        sourceCursor: 0,
        destinationCell: 0,
        hold: 0,
        repeat: 0,
        pending: 0,
      },
      {
        initialDestinationLow: 0,
        initialDestinationHigh: 0,
        status: 0,
        delay: 0,
        height: 0,
        sourceCursor: 0,
        destinationCell: 0,
        hold: 0,
        repeat: 0,
        pending: 0,
      },
      {
        initialDestinationLow: 0,
        initialDestinationHigh: 0,
        status: 0,
        delay: 0,
        height: 0,
        sourceCursor: 0,
        destinationCell: 0,
        hold: 0,
        repeat: 0,
        pending: 0,
      },
      {
        initialDestinationLow: 0,
        initialDestinationHigh: 0,
        status: 0,
        delay: 0,
        height: 0,
        sourceCursor: 0,
        destinationCell: 0,
        hold: 0,
        repeat: 0,
        pending: 0,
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
  },
  renderer: {
    workspace: {
      temporaryValues: [0, 0, 0, 0],
      tileIndex: 0,
      sourceOrOverlay: 0,
      tileCursor: 0,
      cursorCopy: 0,
      descriptorPointer: 0,
      motionCalculation: 0,
      spriteBank: 0,
      assetColumns: 0,
      assetRow: 0,
      assetColumn: 0,
      assetParameter: 138,
      savedScore: [0, 0, 0],
    },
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
    hardwareProfile: 0,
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
  audio: {
    soundSequence: 0,
    initializedSoundSequence: 0,
    soundEnabled: 255,
    musicEnabled: 255,
    soundTrackHigh: 2,
    soundTrackLow: 0,
    activeSoundTrackCounter: 255,
    speakerVoiceCursor: 0,
    tracks: [
      {
        pitch: 1072,
        targetPitch: 1072,
        gate: 64,
        envelopeAttack: 0,
        envelopeDecay: 3,
        envelopePhase: 0,
        instrumentParameter4: 0,
        instrumentParameter5: 0,
        volume: 40,
        noise: 16,
        glideEnabled: 0,
        glideStep: 0,
        octaveOffset: 0,
        vibratoEnabled: 0,
        vibratoGated: 0,
        vibratoStep: 0,
        vibratoPeriod: 0,
        status: 129,
        commandCursor: 10,
        patternPending: 0,
        patternCursor: 3,
        noteTicks: 1,
        releaseTicks: 1,
        noteFlags: 0,
        octave: 2,
        note: 1,
        tickCountdown: 1,
        envelopeCounter: 0,
        volumeCounter: 0,
        attackCounter: 0,
        decayCounter: 3,
        loopCounter: 1,
        vibratoDirection: 0,
        vibratoRestart: 255,
        lastTargetLow: 0,
        vibratoPitch: 0,
        vibratoTicks: 0,
        commandStream: 27728,
        pattern: 28488,
      },
      {
        pitch: 2144,
        targetPitch: 2144,
        gate: 64,
        envelopeAttack: 0,
        envelopeDecay: 1,
        envelopePhase: 128,
        instrumentParameter4: 1,
        instrumentParameter5: 0,
        volume: 74,
        noise: 0,
        glideEnabled: 0,
        glideStep: 0,
        octaveOffset: 255,
        vibratoEnabled: 255,
        vibratoGated: 0,
        vibratoStep: 5,
        vibratoPeriod: 8,
        status: 129,
        commandCursor: 0,
        patternPending: 0,
        patternCursor: 2,
        noteTicks: 1,
        releaseTicks: 1,
        noteFlags: 0,
        octave: 3,
        note: 1,
        tickCountdown: 1,
        envelopeCounter: 0,
        volumeCounter: 0,
        attackCounter: 0,
        decayCounter: 1,
        loopCounter: 0,
        vibratoDirection: 0,
        vibratoRestart: 0,
        lastTargetLow: 96,
        vibratoPitch: 2144,
        vibratoTicks: 4,
        commandStream: 27824,
        pattern: 28243,
      },
      {
        pitch: 8114,
        targetPitch: 8576,
        gate: 64,
        envelopeAttack: 0,
        envelopeDecay: 9,
        envelopePhase: 2,
        instrumentParameter4: 2,
        instrumentParameter5: 21,
        volume: 26,
        noise: 3,
        glideEnabled: 255,
        glideStep: 4,
        octaveOffset: 0,
        vibratoEnabled: 255,
        vibratoGated: 0,
        vibratoStep: 30,
        vibratoPeriod: 4,
        status: 129,
        commandCursor: 32,
        patternPending: 0,
        patternCursor: 4,
        noteTicks: 1,
        releaseTicks: 1,
        noteFlags: 0,
        octave: 5,
        note: 1,
        tickCountdown: 1,
        envelopeCounter: 0,
        volumeCounter: 0,
        attackCounter: 0,
        decayCounter: 9,
        loopCounter: 0,
        vibratoDirection: 255,
        vibratoRestart: 0,
        lastTargetLow: 0,
        vibratoPitch: 8114,
        vibratoTicks: 2,
        commandStream: 27906,
        pattern: 28346,
      },
      {
        pitch: 4544,
        targetPitch: 4288,
        gate: 0,
        envelopeAttack: 0,
        envelopeDecay: 0,
        envelopePhase: 128,
        instrumentParameter4: 0,
        instrumentParameter5: 0,
        volume: 154,
        noise: 122,
        glideEnabled: 0,
        glideStep: 0,
        octaveOffset: 0,
        vibratoEnabled: 255,
        vibratoGated: 0,
        vibratoStep: 48,
        vibratoPeriod: 3,
        status: 0,
        commandCursor: 0,
        patternPending: 1,
        patternCursor: 21,
        noteTicks: 0,
        releaseTicks: 1,
        noteFlags: 0,
        octave: 4,
        note: 1,
        tickCountdown: 1,
        envelopeCounter: 0,
        volumeCounter: 0,
        attackCounter: 0,
        decayCounter: 0,
        loopCounter: 0,
        vibratoDirection: 0,
        vibratoRestart: 0,
        lastTargetLow: 192,
        vibratoPitch: 4544,
        vibratoTicks: 2,
        commandStream: 27821,
        pattern: 29000,
      },
      {
        pitch: 7216,
        targetPitch: 7216,
        gate: 0,
        envelopeAttack: 0,
        envelopeDecay: 0,
        envelopePhase: 128,
        instrumentParameter4: 0,
        instrumentParameter5: 0,
        volume: 154,
        noise: 122,
        glideEnabled: 0,
        glideStep: 0,
        octaveOffset: 0,
        vibratoEnabled: 255,
        vibratoGated: 0,
        vibratoStep: 48,
        vibratoPeriod: 3,
        status: 0,
        commandCursor: 0,
        patternPending: 1,
        patternCursor: 2,
        noteTicks: 0,
        releaseTicks: 1,
        noteFlags: 0,
        octave: 4,
        note: 10,
        tickCountdown: 1,
        envelopeCounter: 0,
        volumeCounter: 0,
        attackCounter: 0,
        decayCounter: 0,
        loopCounter: 0,
        vibratoDirection: 255,
        vibratoRestart: 0,
        lastTargetLow: 48,
        vibratoPitch: 7216,
        vibratoTicks: 1,
        commandStream: 27898,
        pattern: 29038,
      },
      {
        pitch: 4992,
        targetPitch: 5088,
        gate: 0,
        envelopeAttack: 0,
        envelopeDecay: 0,
        envelopePhase: 128,
        instrumentParameter4: 0,
        instrumentParameter5: 0,
        volume: 154,
        noise: 122,
        glideEnabled: 0,
        glideStep: 0,
        octaveOffset: 0,
        vibratoEnabled: 255,
        vibratoGated: 0,
        vibratoStep: 48,
        vibratoPeriod: 3,
        status: 0,
        commandCursor: 0,
        patternPending: 1,
        patternCursor: 12,
        noteTicks: 0,
        releaseTicks: 1,
        noteFlags: 0,
        octave: 4,
        note: 0,
        tickCountdown: 1,
        envelopeCounter: 0,
        volumeCounter: 0,
        attackCounter: 0,
        decayCounter: 0,
        loopCounter: 0,
        vibratoDirection: 0,
        vibratoRestart: 0,
        lastTargetLow: 224,
        vibratoPitch: 4992,
        vibratoTicks: 0,
        commandStream: 28002,
        pattern: 29055,
      },
    ],
    voices: [
      { countdown: 0, frequencyHz: 0, cachedPitch: 0 },
      { countdown: 0, frequencyHz: 0, cachedPitch: 0 },
      { countdown: 0, frequencyHz: 0, cachedPitch: 0 },
    ],
    synthVoices: [
      { pitch: 0, attack: 0, decay: 0, control: 0, volume: 0, noise: 0 },
      { pitch: 0, attack: 0, decay: 0, control: 0, volume: 0, noise: 0 },
      { pitch: 0, attack: 0, decay: 0, control: 0, volume: 0, noise: 0 },
    ],
    outputEffectControl: 0,
    outputNoiseControl: 0,
    sequencePriorities: [
      0, 0, 255, 127, 126, 100, 1, 0, 129, 129, 4, 90, 1, 120, 3, 0, 4, 0, 126, 0, 130, 160, 160,
      255, 0, 0, 0, 0, 183, 83, 180, 86,
    ],
    currentCommandStream: 0,
    currentPattern: 0,
    currentInstrument: 0,
    modulationControl: 193,
    masterVolume: 31,
    noiseControl: 76,
    envelopeReset: 128,
    modulationParameterA: 0,
    modulationParameterB: 0,
    musicInitialized: 255,
    fadeCounter: 0,
    effectControl: 0,
    tickReload: 1,
    glideHigh: 0,
    glideLow: 64,
    patternBase: 28163,
    patternDirectoryLow: 28007,
    patternDirectoryHigh: 28008,
    outputModulation: 0,
    outputVolume: 0,
    savedPatternBank: [28163, 28008, 28007],
  },
  input: {
    inputDeviceChoice: 0,
    activeLowControls: 0,
    cachedKey: 0,
    lastKeyboardScan: 0,
    demoInputCountdown: 0,
    demoInputMask: 0,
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
  stage: {
    stageScriptCursor: 0,
    localCursor: 0,
    savedReturn: 0,
    blockingSpawn: 0,
    spawnPosition: 0,
    pendingDescriptor: 0,
    progressSnapshot: 0,
    streamMarker: 0,
    finished: 0,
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
    highlightAddress: 65535,
  },
} satisfies ComponentDefaults;
/** Each game receives independent records and lists. */
export function initializeComponentDefaults(game: GameComponents): void {
  Object.assign(game.entities, structuredClone(COMPONENT_DEFAULTS.entities));
  Object.assign(game.background, structuredClone(COMPONENT_DEFAULTS.background));
  Object.assign(game.renderer, structuredClone(COMPONENT_DEFAULTS.renderer));
  Object.assign(game.session, structuredClone(COMPONENT_DEFAULTS.session));
  Object.assign(game.audio, structuredClone(COMPONENT_DEFAULTS.audio));
  Object.assign(game.input, structuredClone(COMPONENT_DEFAULTS.input));
  Object.assign(game.hud, structuredClone(COMPONENT_DEFAULTS.hud));
  Object.assign(game.stage, structuredClone(COMPONENT_DEFAULTS.stage));
  Object.assign(game.timing, structuredClone(COMPONENT_DEFAULTS.timing));
  Object.assign(game.highScores, structuredClone(COMPONENT_DEFAULTS.highScores));
}
