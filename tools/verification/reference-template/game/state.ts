import type { Memory } from '../platform/memory.js';

/** Scalars and tables are views, never copies: overlapping original bytes stay aliased. */
export class ByteCell {
  constructor(readonly memory: Memory, readonly segment: () => number, readonly offset: number) {}
  get value(): number { return this.memory.read8(this.segment(), this.offset); }
  set value(v: number) { this.memory.write8(this.segment(), this.offset, v); }
}
export class WordCell extends ByteCell {
  readonly low = new ByteCell(this.memory, this.segment, this.offset);
  readonly high = new ByteCell(this.memory, this.segment, this.offset + 1);
  override get value(): number { return this.memory.read16(this.segment(), this.offset); }
  override set value(v: number) { this.memory.write16(this.segment(), this.offset, v); }
}
export class ByteTable extends ByteCell {
  get(index: number): number { return this.memory.read8(this.segment(), this.offset + index); }
  set(index: number, value: number): void { this.memory.write8(this.segment(), this.offset + index, value); }
}

/** Named roles with lifetimes still sharing scratch bytes. */
export class Scratch {
  constructor(readonly memory: Memory, readonly segment: () => number) {
    this.tileIndex = new WordCell(this.memory, this.segment, 0x7540);
    this.sourceOrOverlay = new WordCell(this.memory, this.segment, 0x7544);
    this.leadingScoreDigit = this.sourceOrOverlay.low;
    this.tileCursor = new WordCell(this.memory, this.segment, 0x7548);
    this.cursorCopy = new WordCell(this.memory, this.segment, 0x754a);
  }
  readonly tileIndex: WordCell;
  readonly sourceOrOverlay: WordCell;
  readonly leadingScoreDigit: ByteCell;
  readonly tileCursor: WordCell;
  readonly cursorCopy: WordCell;
}

export class GameState {
  constructor(readonly memory: Memory, readonly segment: () => number) {
    this.scratch = new Scratch(this.memory, this.segment);
    this.rngState = new ByteCell(this.memory, this.segment, 0x7542);
    this.randomBoundOrResult = new ByteCell(this.memory, this.segment, 0x7543);
    this.pollingRngState = new WordCell(this.memory, this.segment, 0x88cd);
    this.inputDeviceChoice = new ByteCell(this.memory, this.segment, 0x759e);
    this.activeLowControls = new ByteCell(this.memory, this.segment, 0x854a);
    this.fireHistoryOne = new ByteCell(this.memory, this.segment, 0x756f);
    this.fireHistoryTwo = new ByteCell(this.memory, this.segment, 0x7570);
    this.controlsOne = new ByteCell(this.memory, this.segment, 0x7571);
    this.controlsTwo = new ByteCell(this.memory, this.segment, 0x7572);
    this.cachedKey = new ByteCell(this.memory, this.segment, 0x755f);
    this.playerEntitySlot = new ByteCell(this.memory, this.segment, 0x7577);
    this.currentEntitySlot = new ByteCell(this.memory, this.segment, 0x7576);
    this.entityRole = new ByteTable(this.memory, this.segment, 0x75b2);
    this.entityTimeout = new ByteTable(this.memory, this.segment, 0x783b);
    this.entityTimeoutTrigger = new ByteTable(this.memory, this.segment, 0x780e);
    this.timeoutPrescaler = new ByteCell(this.memory, this.segment, 0x1301);
    this.playerCountOrDemo = new ByteCell(this.memory, this.segment, 0x759d);
    this.activePlayerOrdinal = new ByteCell(this.memory, this.segment, 0x759c);
    this.activeLives = new ByteCell(this.memory, this.segment, 0x7599);
    this.alternateLives = new ByteCell(this.memory, this.segment, 0x75a5);
    this.scoreLow = new ByteCell(this.memory, this.segment, 0x7556);
    this.scoreMiddle = new ByteCell(this.memory, this.segment, 0x7557);
    this.scoreHigh = new ByteCell(this.memory, this.segment, 0x7558);
    this.scoreBytes = new ByteTable(this.memory, this.segment, 0x7556);
    this.scoreDigits = new ByteTable(this.memory, this.segment, 0x7559);
    this.activePlayerSave = new ByteTable(this.memory, this.segment, 0x7860);
    this.alternatePlayerSave = new ByteTable(this.memory, this.segment, 0x7874);
    this.stageProgress = new ByteCell(this.memory, this.segment, 0x762e);
    this.alternateStageProgress = new ByteCell(this.memory, this.segment, 0x75aa);
    this.soundSequence = new ByteCell(this.memory, this.segment, 0x7631);
    this.initializedSoundSequence = new ByteCell(this.memory, this.segment, 0x7632);
    this.soundPriority = new ByteTable(this.memory, this.segment, 0x4f34);
    this.scriptBase = new WordCell(this.memory, this.segment, 0x7573);
    this.verticalDelta = new ByteCell(this.memory, this.segment, 0x7575);
    this.scriptLoopCounter = new ByteTable(this.memory, this.segment, 0x776e);
    this.scriptFlags = new ByteTable(this.memory, this.segment, 0x7773);
    this.scriptCallback = new WordCell(this.memory, this.segment, 0x4c9b);
    this.savedScriptCursor = new ByteCell(this.memory, this.segment, 0x4c9d);
    this.motionPhase = new ByteTable(this.memory, this.segment, 0x75d0);
    this.motionPacked = new ByteTable(this.memory, this.segment, 0x75d5);
    this.motionLow = new ByteTable(this.memory, this.segment, 0x75c6);
    this.motionHigh = new ByteTable(this.memory, this.segment, 0x75cb);
    this.frameSelector = new ByteTable(this.memory, this.segment, 0x7764);
    this.framePhase = new ByteTable(this.memory, this.segment, 0x778c);
    this.frameDuration = new ByteTable(this.memory, this.segment, 0x7769);
    this.frameDurationCopy = new ByteTable(this.memory, this.segment, 0x3fa0);
    this.entityHealth = new ByteTable(this.memory, this.segment, 0x75fd);
    this.entityDirection = new ByteTable(this.memory, this.segment, 0x7616);
    this.entityHorizontalDelta = new ByteTable(this.memory, this.segment, 0x7611);
    this.entityActionMode = new ByteTable(this.memory, this.segment, 0x761b);
    this.callbackFlagA = new ByteTable(this.memory, this.segment, 0x77b4);
    this.callbackFlagB = new ByteTable(this.memory, this.segment, 0x77b9);
    this.videoMode = new ByteCell(this.memory, this.segment, 0x8570);
    this.spanDataSegment = new WordCell(this.memory, this.segment, 0x9213);
    this.spanDrawer = new WordCell(this.memory, this.segment, 0x921b);
    this.clipLeft = new ByteCell(this.memory, this.segment, 0x855d);
    this.clipRight = new ByteCell(this.memory, this.segment, 0x855e);
    this.clipTop = new ByteCell(this.memory, this.segment, 0x855f);
    this.clipBottom = new ByteCell(this.memory, this.segment, 0x8560);
    this.directionConflicts = new ByteTable(this.memory, this.segment, 0x417d);
    this.savedLowRegisterScratch = new ByteTable(this.memory, this.segment, 0x754c);
    this.stageVariant = new ByteCell(this.memory, this.segment, 0x7589);
    this.stageCompletionCountdown = new ByteCell(this.memory, this.segment, 0x7598);
    this.alternateScoreBcd = new ByteTable(this.memory, this.segment, 0x75a6);
    this.entityXLow = new ByteTable(this.memory, this.segment, 0x75bc);
    this.entityXHigh = new ByteTable(this.memory, this.segment, 0x75c1);
    this.entityAiCommand = new ByteTable(this.memory, this.segment, 0x75df);
    this.entityY = new ByteTable(this.memory, this.segment, 0x75e4);
    this.entityFacing = new ByteTable(this.memory, this.segment, 0x75e9);
    this.entityInitialYOrYCopy = new ByteTable(this.memory, this.segment, 0x75f8);
    this.entityAssetVariant = new ByteTable(this.memory, this.segment, 0x7602);
    this.entityAnimationFrame = new ByteTable(this.memory, this.segment, 0x7607);
    this.demoInputCountdown = new ByteCell(this.memory, this.segment, 0x7623);
    this.demoInputMask = new ByteCell(this.memory, this.segment, 0x7624);
    this.savedPlayerCountBeforeDemo = new ByteCell(this.memory, this.segment, 0x7625);
    this.entityLaneBaselines = new ByteTable(this.memory, this.segment, 0x76d8);
    this.entityPreviousCommand = new ByteTable(this.memory, this.segment, 0x7778);
    this.entityDescriptorKind = new ByteTable(this.memory, this.segment, 0x7809);
    this.tileScrollProgress = new ByteCell(this.memory, this.segment, 0x7888);
    this.lastBiosTickLow = new WordCell(this.memory, this.segment, 0x7f61);
    this.elapsedTickAccumulator = new WordCell(this.memory, this.segment, 0x7f63);
    this.gameFrameCounter = new WordCell(this.memory, this.segment, 0x7f65);
    this.machineModelByte = new ByteCell(this.memory, this.segment, 0x88cf);
    this.lastRawKeyboardScan = new ByteCell(this.memory, this.segment, 0x88d5);
    this.resourceDestinationOffset = new WordCell(this.memory, this.segment, 0x88d6);
    this.resourceFileHandle = new WordCell(this.memory, this.segment, 0x88d9);
    this.gameportEnabled = new ByteCell(this.memory, this.segment, 0x8c0b);
    this.joystickCenterX = new WordCell(this.memory, this.segment, 0x8c0c);
    this.joystickThresholdX = new WordCell(this.memory, this.segment, 0x8c0e);
    this.joystickCenterY = new WordCell(this.memory, this.segment, 0x8c10);
    this.joystickThresholdYFromX = new WordCell(this.memory, this.segment, 0x8c12);
    this.soundEnabled = new ByteCell(this.memory, this.segment, 0x8d6c);
    this.musicEnabled = new ByteCell(this.memory, this.segment, 0x8d6d);
    this.speakerVoiceCursor = new ByteCell(this.memory, this.segment, 0x8d6e);
    this.speakerVoiceCountdowns = new ByteTable(this.memory, this.segment, 0x8d7b);
    this.entityScriptAddressLow = new ByteTable(this.memory, this.segment, 0x775a);
    this.entityScriptAddressHigh = new ByteTable(this.memory, this.segment, 0x775f);
    this.entitySavedScriptLow = new ByteTable(this.memory, this.segment, 0x77f0);
    this.entityScriptReturnLow = new ByteTable(this.memory, this.segment, 0x77fa);
    this.stageScriptCursor = new WordCell(this.memory, this.segment, 0x7593);
    this.entityXFraction = new ByteTable(this.memory, this.segment, 0x75b7);
    this.entityProjectedX = new ByteTable(this.memory, this.segment, 0x75f3);
    this.entityGeometryFrame = new ByteTable(this.memory, this.segment, 0x75ee);
    this.entityGeometryFacing = new ByteTable(this.memory, this.segment, 0x7845);
    this.entityRenderedFrame = new ByteTable(this.memory, this.segment, 0x77e6);
    this.entityPendingCommand = new ByteTable(this.memory, this.segment, 0x75da);
    this.entityActionTableLow = new ByteTable(this.memory, this.segment, 0x777d);
    this.entityActionTableHigh = new ByteTable(this.memory, this.segment, 0x7782);
    this.entityLinkedSlot = new ByteTable(this.memory, this.segment, 0x77aa);
    this.entityLinkedState = new ByteTable(this.memory, this.segment, 0x77af);
    this.entityRequestKind = new ByteTable(this.memory, this.segment, 0x3fdf);
    this.entityActionLockTicks = new ByteTable(this.memory, this.segment, 0x7822);
    this.entityBaseCommand = new ByteTable(this.memory, this.segment, 0x7827);
    this.entityStoredLinkedCommand = new ByteTable(this.memory, this.segment, 0x784a);
    this.entityTargetSlot = new ByteTable(this.memory, this.segment, 0x7854);
    this.entityCallbackMode = new ByteTable(this.memory, this.segment, 0x7831);
    this.entityBoundaryState = new ByteTable(this.memory, this.segment, 0x7836);
    this.cameraScrollStep = new ByteCell(this.memory, this.segment, 0x7553);
    this.cameraTilePhase = new ByteCell(this.memory, this.segment, 0x7550);
    this.worldColumn = new WordCell(this.memory, this.segment, 0x7564);
    this.backgroundStream = new WordCell(this.memory, this.segment, 0x756b);
    this.backgroundDescriptorTable = new WordCell(this.memory, this.segment, 0x7569);
    this.stageLayoutSelector = new ByteCell(this.memory, this.segment, 0x756d);
    this.backgroundProcessingMode = new ByteCell(this.memory, this.segment, 0x1ca7);
    this.rendererResponseCount = new ByteCell(this.memory, this.segment, 0x7626);
    this.rendererResponsePhase = new ByteCell(this.memory, this.segment, 0x7627);
    this.rendererCombinedPhase = new ByteCell(this.memory, this.segment, 0x7628);
    this.sceneCallbackFlag = new ByteCell(this.memory, this.segment, 0x7629);
    this.stageTimerTickCountdown = new ByteCell(this.memory, this.segment, 0x762a);
    this.stageTimeDigits = new ByteTable(this.memory, this.segment, 0x75af);
    this.highScoreData = new ByteTable(this.memory, this.segment, 0x2328);
    this.highScoreNameCursor = new ByteCell(this.memory, this.segment, 0x785c);
    this.highScoreNameByteOffset = new ByteCell(this.memory, this.segment, 0x785d);
    this.highScoreEntryTimeout = new WordCell(this.memory, this.segment, 0x785e);
    this.soundTrackHigh = new ByteCell(this.memory, this.segment, 0x63f2);
    this.soundTrackLow = new ByteCell(this.memory, this.segment, 0x63f3);
    this.activeSoundTrackCounter = new ByteCell(this.memory, this.segment, 0x63f1);
    this.soundPitchLow = new ByteTable(this.memory, this.segment, 0x6468);
    this.soundPitchHigh = new ByteTable(this.memory, this.segment, 0x646e);
    this.soundTargetPitchLow = new ByteTable(this.memory, this.segment, 0x6474);
    this.soundTargetPitchHigh = new ByteTable(this.memory, this.segment, 0x647a);
    this.virtualSoundRegisters = new ByteTable(this.memory, this.segment, 0x852d);
    this.backgroundColumnStatus = new ByteTable(this.memory, this.segment, 0x7705);
    this.backgroundColumnDelay = new ByteTable(this.memory, this.segment, 0x771a);
    this.backgroundColumnHeight = new ByteTable(this.memory, this.segment, 0x76fe);
    this.backgroundColumnSourceLow = new ByteTable(this.memory, this.segment, 0x7578);
    this.backgroundColumnSourceHigh = new ByteTable(this.memory, this.segment, 0x757f);
    this.backgroundColumnDestinationLow = new ByteTable(this.memory, this.segment, 0x76e2);
    this.backgroundColumnDestinationHigh = new ByteTable(this.memory, this.segment, 0x76e9);
    this.backgroundOverlayStatus = new ByteTable(this.memory, this.segment, 0x7728);
    this.backgroundOverlayPointerLow = new ByteTable(this.memory, this.segment, 0x773c);
    this.backgroundOverlayPointerHigh = new ByteTable(this.memory, this.segment, 0x7732);
    this.backgroundOverlayHeightIndex = new ByteTable(this.memory, this.segment, 0x7750);
    this.backgroundOverlayFill = new ByteTable(this.memory, this.segment, 0x7746);
    this.rendererFlags = new ByteCell(this.memory, this.segment, 0x8511);
    this.rendererActiveRegions = new ByteCell(this.memory, this.segment, 0x8510);
    this.rendererDirtyRegions = new ByteCell(this.memory, this.segment, 0x8513);
    this.rendererControl = new ByteCell(this.memory, this.segment, 0x8515);
    this.rendererModeFlags = new ByteCell(this.memory, this.segment, 0x8516);
    this.rendererPhaseAndFlags = new ByteCell(this.memory, this.segment, 0x8514);
    this.sceneContinuation = new WordCell(this.memory, this.segment, 0x855b);
    this.filenameBuffer = new ByteTable(this.memory, this.segment, 0x88ed);
  }
  readonly scratch: Scratch;
  readonly rngState: ByteCell;
  readonly randomBoundOrResult: ByteCell;
  readonly pollingRngState: WordCell;
  readonly inputDeviceChoice: ByteCell;
  readonly activeLowControls: ByteCell;
  readonly fireHistoryOne: ByteCell;
  readonly fireHistoryTwo: ByteCell;
  readonly controlsOne: ByteCell;
  readonly controlsTwo: ByteCell;
  readonly cachedKey: ByteCell;
  readonly playerEntitySlot: ByteCell;
  readonly currentEntitySlot: ByteCell;
  readonly entityRole: ByteTable;
  readonly entityTimeout: ByteTable;
  readonly entityTimeoutTrigger: ByteTable;
  readonly timeoutPrescaler: ByteCell;
  readonly playerCountOrDemo: ByteCell;
  readonly activePlayerOrdinal: ByteCell;
  readonly activeLives: ByteCell;
  readonly alternateLives: ByteCell;
  readonly scoreLow: ByteCell;
  readonly scoreMiddle: ByteCell;
  readonly scoreHigh: ByteCell;
  readonly scoreBytes: ByteTable;
  readonly scoreDigits: ByteTable;
  readonly activePlayerSave: ByteTable;
  readonly alternatePlayerSave: ByteTable;
  readonly stageProgress: ByteCell;
  readonly alternateStageProgress: ByteCell;
  readonly soundSequence: ByteCell;
  readonly initializedSoundSequence: ByteCell;
  readonly soundPriority: ByteTable;
  readonly scriptBase: WordCell;
  readonly verticalDelta: ByteCell;
  readonly scriptLoopCounter: ByteTable;
  readonly scriptFlags: ByteTable;
  readonly scriptCallback: WordCell;
  readonly savedScriptCursor: ByteCell;
  readonly motionPhase: ByteTable;
  readonly motionPacked: ByteTable;
  readonly motionLow: ByteTable;
  readonly motionHigh: ByteTable;
  readonly frameSelector: ByteTable;
  readonly framePhase: ByteTable;
  readonly frameDuration: ByteTable;
  readonly frameDurationCopy: ByteTable;
  readonly entityHealth: ByteTable;
  readonly entityDirection: ByteTable;
  readonly entityHorizontalDelta: ByteTable;
  readonly entityActionMode: ByteTable;
  readonly callbackFlagA: ByteTable;
  readonly callbackFlagB: ByteTable;
  readonly videoMode: ByteCell;
  readonly spanDataSegment: WordCell;
  readonly spanDrawer: WordCell;
  readonly clipLeft: ByteCell;
  readonly clipRight: ByteCell;
  readonly clipTop: ByteCell;
  readonly clipBottom: ByteCell;
  readonly directionConflicts: ByteTable;
  /** Used to save caller BL/CL while selecting an entity command. */
  readonly savedLowRegisterScratch: ByteTable;
  /** Physical stage selection advanced through nonlinear0C19 table. */
  readonly stageVariant: ByteCell;
  /** Countdown during stage-finish handling; saved for alternate player. */
  readonly stageCompletionCountdown: ByteCell;
  /** Saved packed-BCD score of inactive player. */
  readonly alternateScoreBcd: ByteTable;
  /** Low byte of original entity X units. Spawn byte is doubled; renderer divides joined value by2. */
  readonly entityXLow: ByteTable;
  /** High byte/carry paired with75BC. */
  readonly entityXHigh: ByteTable;
  /** Stored command chosen for non-player entity by40B3. */
  readonly entityAiCommand: ByteTable;
  /** Original entity vertical coordinate. */
  readonly entityY: ByteTable;
  /** Nonzero changes horizontal control interpretation to facing-relative. */
  readonly entityFacing: ByteTable;
  /** Y copy set during entity spawn alongside75E4. */
  readonly entityInitialYOrYCopy: ByteTable;
  /** Assigned actor/asset variant,FF means unassigned. */
  readonly entityAssetVariant: ByteTable;
  /** Frame derived partly from height/type. */
  readonly entityAnimationFrame: ByteTable;
  /** Lifetime of current attract-demo command. */
  readonly demoInputCountdown: ByteCell;
  /** Current generated attract-demo control mask. */
  readonly demoInputMask: ByteCell;
  /** Menu player choice saved before759D becomes0. */
  readonly savedPlayerCountBeforeDemo: ByteCell;
  /** Height baselines59,101,143,185 used by frame calculation. */
  readonly entityLaneBaselines: ByteTable;
  /** Negative entries available to1F74. */
  /** Fallback command when player input has conflicting directions. */
  readonly entityPreviousCommand: ByteTable;
  /** Kind metadata recorded on descriptor spawn and counted by124D. */
  readonly entityDescriptorKind: ByteTable;
  /** Controls whether tile viewport shift occurs at13 orabove. */
  readonly tileScrollProgress: ByteCell;
  /** Last observed low tick word from BIOS1A. */
  readonly lastBiosTickLow: WordCell;
  /** Accumulated/clamped low-word tick changes. */
  readonly elapsedTickAccumulator: WordCell;
  /** Incremented on every7F15 call; reset on large lag. */
  readonly gameFrameCounter: WordCell;
  /** BIOS ROM model sampled during platform init;FDh uses incoming scanAL. */
  readonly machineModelByte: ByteCell;
  /** Last non-reset raw make/break byte seen by keyboard handler. */
  readonly lastRawKeyboardScan: ByteCell;
  /** Saved destination offset assembled from BL/CL for DOS read. */
  readonly resourceDestinationOffset: WordCell;
  /** Handle returned by DOS open and used for read/close. */
  readonly resourceFileHandle: WordCell;
  /** Set0/1 by calibration, gates8C14 conversion. */
  readonly gameportEnabled: ByteCell;
  /** MeasuredXcenter. */
  readonly joystickCenterX: WordCell;
  /** MeasuredX/2. */
  readonly joystickThresholdX: WordCell;
  /** MeasuredYcenter. */
  readonly joystickCenterY: WordCell;
  /** MeasuredX/2, despite preceding Y shift. */
  readonly joystickThresholdYFromX: WordCell;
  /** F1 toggles; disabled timer skips sound processing. */
  readonly soundEnabled: ByteCell;
  /** F2 toggles; selector1 with flag0 makes timer silence instead of playing music. */
  readonly musicEnabled: ByteCell;
  /** Round-robin search start/last selected virtual voice. */
  readonly speakerVoiceCursor: ByteCell;
  /** Active voice gate durations decremented after a selected speaker output. */
  readonly speakerVoiceCountdowns: ByteTable;
  /** Saved script address loaded/saved each entity update. */
  readonly entityScriptAddressLow: ByteTable;
  /** High half paired775A. */
  readonly entityScriptAddressHigh: ByteTable;
  /** Saved interrupted script used byopcode69. */
  readonly entitySavedScriptLow: ByteTable;
  /** Single-level return pointer used byopcode6A/6B. */
  readonly entityScriptReturnLow: ByteTable;
  /** Base stage/spawn stream advanced or replaced by106D/1196. */
  readonly stageScriptCursor: WordCell;
  /** Fractional horizontal-motion accumulator. */
  readonly entityXFraction: ByteTable;
  /** Byte projected X used by original interaction distance tests. */
  readonly entityProjectedX: ByteTable;
  /** Frame index used by original anchor and collision geometry tables. */
  readonly entityGeometryFrame: ByteTable;
  /** Cached facing used for geometry anchor correction. */
  readonly entityGeometryFacing: ByteTable;
  /** Frame used by original span/geometry rendering. */
  readonly entityRenderedFrame: ByteTable;
  /** Requested command with original high-bit priority/type encoding. */
  readonly entityPendingCommand: ByteTable;
  /** Action-map pointer low byte; high byte7782. */
  readonly entityActionTableLow: ByteTable;
  /** Action-map pointer high byte; low byte777D. */
  readonly entityActionTableHigh: ByteTable;
  /** Original linked-entity slot/state byte; some scripts also use it as a small local latch. */
  readonly entityLinkedSlot: ByteTable;
  /** Linked command/state consumed by embedded callbacks. */
  readonly entityLinkedState: ByteTable;
  /** Temporary per-entity requested-command classification. */
  readonly entityRequestKind: ByteTable;
  /** Action-lock counter/state retaining signed sentinel behavior. */
  readonly entityActionLockTicks: ByteTable;
  /** Default command restored when a pending action cannot be used. */
  readonly entityBaseCommand: ByteTable;
  /** Saved command compared against a linked entity previous command. */
  readonly entityStoredLinkedCommand: ByteTable;
  /** Entity target slot used by role-test callbacks. */
  readonly entityTargetSlot: ByteTable;
  /** Original callback/boundary mode retaining0/1/2 and signed states. */
  readonly entityCallbackMode: ByteTable;
  /** Horizontal boundary/facing latch with0/1/FF states. */
  readonly entityBoundaryState: ByteTable;
  /** Requested original horizontal scroll step. */
  readonly cameraScrollStep: ByteCell;
  /** Horizontal scroll phase modulo8. */
  readonly cameraTilePhase: ByteCell;
  /** World progress low/high bytes used by original stream waits. */
  readonly worldColumn: WordCell;
  /** Current background-column stream address. */
  readonly backgroundStream: WordCell;
  /** Background-column descriptor table pointer. */
  readonly backgroundDescriptorTable: WordCell;
  /** Stage layout selector used by background-stream lookup. */
  readonly stageLayoutSelector: ByteCell;
  /** Mode distinguishing original renderer processing flags. */
  readonly backgroundProcessingMode: ByteCell;
  /** Renderer response/shake countdown with negative-disabled state. */
  readonly rendererResponseCount: ByteCell;
  /** Phase selected from original renderer response random table. */
  readonly rendererResponsePhase: ByteCell;
  /** Renderer response phase combined with scroll phase. */
  readonly rendererCombinedPhase: ByteCell;
  /** Shared callback scene flag/counter retaining original values. */
  readonly sceneCallbackFlag: ByteCell;
  /** Prescaler for decimal timer decrement and stamina drain. */
  readonly stageTimerTickCountdown: ByteCell;
  /** Three decimal stage-time digits with borrow. */
  readonly stageTimeDigits: ByteTable;
  /** Ten original six-byte high-score entries: high/mid/lowBCD score and three encoded name bytes. */
  readonly highScoreData: ByteTable;
  /** Current three-character name-entry cursor. */
  readonly highScoreNameCursor: ByteCell;
  /** Current high-score name byte offset into the table. */
  readonly highScoreNameByteOffset: ByteCell;
  /** Dual-byte name-entry timeout counter; resetE0E0 and original byte-overflow progression. */
  readonly highScoreEntryTimeout: WordCell;
  /** Highest selected original sound track index. */
  readonly soundTrackHigh: ByteCell;
  /** Lowest selected original sound track index. */
  readonly soundTrackLow: ByteCell;
  /** Original active-track counter with signed completion behavior. */
  readonly activeSoundTrackCounter: ByteCell;
  /** Low byte of per-track current pitch word; high646E. */
  readonly soundPitchLow: ByteTable;
  /** High byte of per-track current pitch word; low6468. */
  readonly soundPitchHigh: ByteTable;
  /** Low byte of per-track target pitch word; high647A. */
  readonly soundTargetPitchLow: ByteTable;
  /** High byte of per-track target pitch word; low6474. */
  readonly soundTargetPitchHigh: ByteTable;
  /** Original virtual sound register bank consumed by the PC-speaker mixer. */
  readonly virtualSoundRegisters: ByteTable;
  /** Seven original background-column statuses with negative-free sentinel. */
  readonly backgroundColumnStatus: ByteTable;
  /** Original background-column delay/countdown with signed state. */
  readonly backgroundColumnDelay: ByteTable;
  /** Column copy extent from the original four-byte descriptor. */
  readonly backgroundColumnHeight: ByteTable;
  /** Per-column source pointer low byte; high757F. */
  readonly backgroundColumnSourceLow: ByteTable;
  /** Per-column source pointer high byte; low7578. */
  readonly backgroundColumnSourceHigh: ByteTable;
  /** Per-column destination pointer low byte; high76E9. */
  readonly backgroundColumnDestinationLow: ByteTable;
  /** Per-column destination pointer high byte; low76E2. */
  readonly backgroundColumnDestinationHigh: ByteTable;
  /** Ten original overlay-column states with negative-free sentinel. */
  readonly backgroundOverlayStatus: ByteTable;
  /** Overlay-column destination pointer low byte; high7732. */
  readonly backgroundOverlayPointerLow: ByteTable;
  /** Overlay-column destination pointer high byte; low773C. */
  readonly backgroundOverlayPointerHigh: ByteTable;
  /** Overlay height/dispatch index used by original25-entry painter table. */
  readonly backgroundOverlayHeightIndex: ByteTable;
  /** Original overlay fill/attribute byte. */
  readonly backgroundOverlayFill: ByteTable;
  /** Original renderer option flags; bit10 enables rectangle drawing. */
  readonly rendererFlags: ByteCell;
  /** Active renderer region mask. */
  readonly rendererActiveRegions: ByteCell;
  /** Dirty renderer region mask. */
  readonly rendererDirtyRegions: ByteCell;
  /** Original renderer region/control mask, includingFE callback writes. */
  readonly rendererControl: ByteCell;
  /** Original renderer mode/source-layout flags. */
  readonly rendererModeFlags: ByteCell;
  /** Renderer phase in lower bits and original option flags in upper bits. */
  readonly rendererPhaseAndFlags: ByteCell;
  /** Near scene continuation pointer, including0252 configuration and0523RET hook. */
  readonly sceneContinuation: WordCell;
  readonly filenameBuffer: ByteTable;

  // Original pairs exchanged at 0851..08F7. Unknown field meanings remain explicit.
  readonly playerStatePairs = [
    [0x75a0, 0x75a1], // Unmapped player field: preserve raw storage until consumers are understood.
    [0x762b, 0x762c], // Unmapped player field.
    [0x7598, 0x75a9], // Stage completion countdown.
    [0x7589, 0x75a4], // Stage variant.
    [0x7620, 0x7621], // Difficulty.
    [0x1028, 0x75a2], [0x1029, 0x75a3], // Displayed stage digits.
    [0x7556, 0x75a6], [0x7557, 0x75a7], [0x7558, 0x75a8], // Packed BCD score.
  ] as const;
  readByte(offset: number): number { return this.memory.read8(this.segment(), offset); }
  writeByte(offset: number, value: number): void { this.memory.write8(this.segment(), offset, value); }
}
