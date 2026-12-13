# Original routines to TypeScript

Every one of the 298 recovered entries has an explicit disposition below. An original entry may merge into a loop, split into preparation and waiting, disappear as a no-op or saved temporary, or become a platform adapter. A row is a correspondence, not an assertion of exhaustive path testing.

[Actual TypeScript signatures and resolved calls](../analysis/typescript-call-graph.json), [contracts, original ranges and hashes](../analysis/ports.json), [original call edges](call-graph.md), and [verification scope](native-translation.md) preserve the evidence. The `name` and `contract` fields in ports.json describe the original machine interface; `typescript` describes the current interface.

| Original address | Current implementation | Disposition | Correspondence |
| --- | --- | --- | --- |
| `0000:0000` | [returnImmediately](../docs/typescript-architecture.md) | eliminated | Original empty hook has no game effect; callers need no substitute function. |
| `0000:0001` | [drawStaminaBarFrame](../src/game/rendering/tiles.ts#L107) | translated | Original body translated to named domain parameters, state and results. |
| `0000:002b` | [drawStaminaBarFill](../src/game/rendering/tiles.ts#L119) | translated | Original body translated to named domain parameters, state and results. |
| `0000:0061` | [randomInteger](../src/game/random.ts#L5) | platform-adapter | Math.random replaces the original random sequence by user request. |
| `0000:0086` | [GameInput.readActiveControls](../src/game/input/controls.ts#L33) | translated | Original body translated to named domain parameters, state and results. |
| `0000:00be` | [returnFromReservedHook](../docs/typescript-architecture.md) | eliminated | Original empty hook has no game effect; callers need no substitute function. |
| `0000:00c0` | [BackgroundBands.resetSceneRendererState](../src/game/rendering/scene/bands.ts#L199) | translated | Original body translated to named domain parameters, state and results. |
| `0000:00ff` | [BackgroundBands.resetSceneContinuation](../src/game/rendering/scene/bands.ts#L14) | translated | Original body translated to named domain parameters, state and results. |
| `0000:0116` | [BackgroundBands.restoreRendererBoundsAndContinuation](../src/game/rendering/scene/bands.ts#L20) | translated | Original body translated to named domain parameters, state and results. |
| `0000:0126` | [BackgroundBands.selectFirstBackgroundBand](../src/game/rendering/scene/bands.ts#L33) | translated | Original body translated to named domain parameters, state and results. |
| `0000:01b4` | [BackgroundBands.selectSecondBackgroundBand](../src/game/rendering/scene/bands.ts#L50) | translated | Original body translated to named domain parameters, state and results. |
| `0000:021c` | [BackgroundBands.selectThirdBackgroundBand](../src/game/rendering/scene/bands.ts#L77) | translated | Original body translated to named domain parameters, state and results. |
| `0000:0252` | [BackgroundBands.rebuildBackgroundBandConfiguration](../src/game/rendering/scene/bands.ts#L124) | translated | Original body translated to named domain parameters, state and results. |
| `0000:04ae` | [BackgroundBands.selectFirstBackgroundTransition](../src/game/rendering/scene/bands.ts#L94) | translated | Original body translated to named domain parameters, state and results. |
| `0000:04f9` | [BackgroundBands.selectSecondBackgroundTransition](../src/game/rendering/scene/bands.ts#L109) | translated | Original body translated to named domain parameters, state and results. |
| `0000:0526` | [BadstrGame.runSessionLoop](../src/game/controller.ts#L214) | translated | Original body translated to named domain parameters, state and results. |
| `0000:0671` | [PlayerSession.handlePlayerDeathOrStageCompletion](../src/game/session/players.ts#L214) | translated | Original body translated to named domain parameters, state and results. |
| `0000:06f8` | [BadstrGame.handleAttractDemoExit](../src/game/controller.ts#L522) | translated | Original body translated to named domain parameters, state and results. |
| `0000:0738` | [BadstrGame.waitWithSceneUpdates](../src/game/controller.ts#L174) | translated | Original body translated to named domain parameters, state and results. |
| `0000:0750` | [PlayerSession.initializeStageTimerDigits](../src/game/session/players.ts#L188) | translated | Original body translated to named domain parameters, state and results. |
| `0000:07aa` | [EntityPool.countActiveNonplayerEntities](../src/game/entities/pool.ts#L214) | translated | Original body translated to named domain parameters, state and results. |
| `0000:07c7` | [GameHud.drawPlayerTurnLabel](../src/game/session/hud.ts#L43) | translated | Original body translated to named domain parameters, state and results. |
| `0000:0818` | [PlayerSession.switchPlayerState](../src/game/session/players.ts#L85) | translated | Original body translated to named domain parameters, state and results. |
| `0000:08fb` | [GameHud.drawActivePlayerScore](../src/game/session/hud.ts#L35) | translated | Original body translated to named domain parameters, state and results. |
| `0000:0915` | [PlayerSession.initializeEntityHeightLanes](../src/game/session/players.ts#L101) | translated | Original body translated to named domain parameters, state and results. |
| `0000:092d` | [PlayerSession.tickStageTimeOrDrainStamina](../src/game/session/players.ts#L151) | translated | Original body translated to named domain parameters, state and results. |
| `0000:0975` | [GameHud.updateStageTimerTiles](../src/game/session/hud.ts#L66) | translated | Original body translated to named domain parameters, state and results. |
| `0000:09a7` | [GameHud.blinkLowTimeWarning](../src/game/session/hud.ts#L90) | translated | Original body translated to named domain parameters, state and results. |
| `0000:09d9` | [GameHud.markTimerTileCellsDirty](../src/game/session/hud.ts#L82) | translated | Original body translated to named domain parameters, state and results. |
| `0000:09eb` | [GameHud.drawActivePlayerLives](../src/game/session/hud.ts#L118) | translated | Original body translated to named domain parameters, state and results. |
| `0000:0a02` | [GameHud.drawPlayerStamina](../src/game/session/hud.ts#L133) | translated | Original body translated to named domain parameters, state and results. |
| `0000:0a19` | [GameHud.updateOpponentStaminaPanel](../src/game/session/hud.ts#L149) | translated | Original body translated to named domain parameters, state and results. |
| `0000:0a75` | [GameHud.clearOpponentStaminaPanel](../src/game/session/hud.ts#L142) | translated | Original body translated to named domain parameters, state and results. |
| `0000:0aec` | [drawLivesBar](../src/game/rendering/tiles.ts#L139) | translated | Original body translated to named domain parameters, state and results. |
| `0000:0b37` | [clearLevelTileWorkspace](../docs/typescript-architecture.md) | eliminated | The intro image and city tile layers are independently owned; clearing the old shared tile workspace is obsolete. |
| `0000:0b5a` | [BadstrGame.awardRemainingTimeBonus](../src/game/controller.ts#L562) | translated | Original body translated to named domain parameters, state and results. |
| `0000:0bdb` | [PlayerSession.advanceStageState](../src/game/session/players.ts#L112) | translated | Original body translated to named domain parameters, state and results. |
| `0000:0c24` | [SceneSetup.updateStageNumberPanels](../src/game/rendering/scene/setup.ts#L119) | translated | Original body translated to named domain parameters, state and results. |
| `0000:0c5d` | [SceneSetup.prepareStageStartMessage](../src/game/rendering/scene/setup.ts#L132) | split | Message preparation returns a boolean; the controller supplies the original scene wait. |
| `0000:0c90` | [returnFromStageSetupHook](../docs/typescript-architecture.md) | eliminated | Original empty hook has no game effect; callers need no substitute function. |
| `0000:0c91` | [GameHud.drawHighScoreLeader](../src/game/session/hud.ts#L212) | translated | Original body translated to named domain parameters, state and results. |
| `0000:0cf5` | [SceneSetup.prepareStageBackdrop](../src/game/rendering/scene/setup.ts#L113) | translated | Original body translated to named domain parameters, state and results. |
| `0000:0d06` | [GameHud.initializePlayerSessionState](../src/game/session/hud.ts#L244) | translated | Original body translated to named domain parameters, state and results. |
| `0000:0dcf` | [BadstrGame.runTitleMenuOrEnterDemo](../src/game/controller.ts#L299) | translated | Original body translated to named domain parameters, state and results. |
| `0000:106d` | [StageDirector.advanceEncounters](../src/game/world/stage.ts#L45) | split | All ten native level scripts replace stage-table interpretation. Full supported schedules and checkpoints are compared against the frozen interpreter; arbitrary custom bytecode remains offline evidence. |
| `0000:1196` | [StageDirector.advanceEncounters](../src/game/world/stage.ts#L45) | merged | Native generator control flow replaces inline stage-pointer operands; no runtime pointer helper remains. |
| `0000:124d` | [EntityPool.countActiveEntitiesAndKindMatches](../src/game/entities/pool.ts#L229) | translated | Original body translated to named domain parameters, state and results. |
| `0000:1297` | [EntityPool.checkSpawnCapacityAndFindSlot](../src/game/entities/pool.ts#L251) | translated | Original body translated to named domain parameters, state and results. |
| `0000:12cd` | [EntityPool.advanceEntityTimeouts](../src/game/entities/pool.ts#L184) | translated | Original body translated to named domain parameters, state and results. |
| `0000:1302` | [PlayerSession.initializeStageSpawnStream](../src/game/session/players.ts#L143) | translated | Original body translated to named domain parameters, state and results. |
| `0000:16c4` | [SceneSetup.initializeSceneResourceAndHudTemplate](../src/game/rendering/scene/setup.ts#L107) | translated | Original body translated to named domain parameters, state and results. |
| `0000:16d2` | [SceneSetup.loadSceneResourceAndResetViewport](../src/game/rendering/scene/setup.ts#L78) | translated | Original body translated to named domain parameters, state and results. |
| `0000:170f` | [SceneSetup.buildHudTileTemplate](../src/game/rendering/scene/setup.ts#L96) | translated | Original body translated to named domain parameters, state and results. |
| `0000:17b2` | [SceneSetup.resetAuxiliaryPoolsAndStageLookup](../src/game/rendering/scene/setup.ts#L36) | translated | Original body translated to named domain parameters, state and results. |
| `0000:17dc` | [SceneSetup.invalidateFirstSceneTileRow](../src/game/rendering/scene/setup.ts#L50) | translated | Original body translated to named domain parameters, state and results. |
| `0000:17f3` | [SceneSetup.resetSceneTileOverlayAttributes](../src/game/rendering/scene/setup.ts#L57) | translated | Original body translated to named domain parameters, state and results. |
| `0000:1818` | [SceneSetup.clearSceneTileViewport](../src/game/rendering/scene/setup.ts#L61) | translated | Original body translated to named domain parameters, state and results. |
| `0000:1844` | [SceneSetup.resetViewportAndSceneTiles](../src/game/rendering/scene/setup.ts#L66) | translated | Original body translated to named domain parameters, state and results. |
| `0000:1857` | [SceneSetup.resetViewportRenderFlags](../src/game/rendering/scene/setup.ts#L73) | translated | Original body translated to named domain parameters, state and results. |
| `0000:188f` | [RenderGeometry.restoreSceneRendererConfiguration](../src/game/entities/render-geometry.ts#L162) | translated | Original body translated to named domain parameters, state and results. |
| `0000:18c8` | [BackgroundWorld.advanceSceneScrollAndTileCache](../src/game/world/background.ts#L274) | translated | Original body translated to named domain parameters, state and results. |
| `0000:19c3` | [BackgroundWorld.advanceBackgroundTileColumns](../src/game/world/background.ts#L135) | translated | Original body translated to named domain parameters, state and results. |
| `0000:1a9d` | [RenderGeometry.prepareSceneRendererFlagsAndDerivedPositions](../src/game/entities/render-geometry.ts#L141) | translated | Original body translated to named domain parameters, state and results. |
| `0000:1aea` | [BackgroundWorld.paintBackgroundOverlayColumns](../src/game/world/background.ts#L205) | translated | Original body translated to named domain parameters, state and results. |
| `0000:1c6c` | [BackgroundWorld.advanceRendererResponsePhase](../src/game/world/background.ts#L118) | translated | Original body translated to named domain parameters, state and results. |
| `0000:1c97` | [BackgroundWorld.interpretBackgroundColumnStream](../src/game/world/background.ts#L399) | merged | The stream cursor advances as an ordinary local/data update. |
| `0000:1ca8` | [BackgroundWorld.resetBackgroundColumnSlots](../src/game/world/background.ts#L79) | translated | Original body translated to named domain parameters, state and results. |
| `0000:1cd7` | [BackgroundWorld.initializeBackgroundColumnStream](../src/game/world/background.ts#L92) | translated | Original body translated to named domain parameters, state and results. |
| `0000:1d1c` | [BackgroundWorld.setBackgroundProcessingMode](../src/game/world/background.ts#L104) | translated | Original body translated to named domain parameters, state and results. |
| `0000:1d21` | [BadstrGame.initializeAndPrefillStageScene](../src/game/controller.ts#L409) | translated | Original body translated to named domain parameters, state and results. |
| `0000:1dc6` | [BackgroundWorld.interpretBackgroundColumnStream](../src/game/world/background.ts#L399) | translated | Original body translated to named domain parameters, state and results. |
| `0000:1e8a` | [BackgroundWorld.readBackgroundColumnDescriptorOperand](../src/game/world/background.ts#L350) | translated | Original body translated to named domain parameters, state and results. |
| `0000:1eac` | [BackgroundWorld.initializeBackgroundColumnSlot](../src/game/world/background.ts#L360) | translated | Original body translated to named domain parameters, state and results. |
| `0000:1f74` | [EntityPool.findFreeAuxiliarySlotDescending](../src/game/entities/pool.ts#L165) | translated | Original body translated to named domain parameters, state and results. |
| `0000:1f83` | [BackgroundWorld.updateScrollRequestFromPlayerX](../src/game/world/background.ts#L245) | translated | Original body translated to named domain parameters, state and results. |
| `0000:1fe7` | [BackgroundWorld.randomizeRendererResponsePhases](../src/game/world/background.ts#L108) | translated | Original body translated to named domain parameters, state and results. |
| `0000:2005` | [BackgroundWorld.shiftTileViewportLeft](../src/game/world/background.ts#L228) | translated | Original body translated to named domain parameters, state and results. |
| `0000:201e` | [BackgroundWorld.clearViewportRightColumn](../src/game/world/background.ts#L239) | translated | Original body translated to named domain parameters, state and results. |
| `0000:236a` | [HighScores.insertHighScoreAndRequestName](../src/game/session/high-scores.ts#L192) | translated | Original body translated to named domain parameters, state and results. |
| `0000:2462` | [drawEncodedTileText](../src/game/rendering/tiles.ts#L58) | translated | Original body translated to named domain parameters, state and results. |
| `0000:2492` | [writeOverlayTile](../src/game/rendering/tiles.ts#L40) | translated | Original body translated to named domain parameters, state and results. |
| `0000:24c3` | [writePrimaryTile](../src/game/rendering/tiles.ts#L22) | translated | Original body translated to named domain parameters, state and results. |
| `0000:24de` | [invalidateTileRectangle](../src/game/rendering/tiles.ts#L14) | translated | Tile rectangle invalidation accumulates bounds; it does not immediately render. |
| `0000:2507` | [fillTileTextSpan](../src/game/rendering/tiles.ts#L73) | merged | Shared fill tail becomes the ordinary span function. |
| `0000:252b` | [drawEncodedTileText](../src/game/rendering/tiles.ts#L58) | merged | Tile cursor bias is an explicit destination argument. |
| `0000:253d` | [BadstrGame.pollKey](../src/game/controller.ts#L134) | merged | Cached-key read and refresh use the named controller input method. |
| `0000:2544` | [BadstrGame.pollKey](../src/game/controller.ts#L134) | merged | Cached-key refresh uses the named controller input method. |
| `0000:2564` | [HighScores.drawHighScoreTable](../src/game/session/high-scores.ts#L50) | translated | Original body translated to named domain parameters, state and results. |
| `0000:261f` | [HighScores.collectHighScoreName](../src/game/session/high-scores.ts#L92) | translated | Original body translated to named domain parameters, state and results. |
| `0000:2704` | [GameInput.readFireHistory](../src/game/input/controls.ts#L51) | translated | Original body translated to named domain parameters, state and results. |
| `0000:270f` | [HighScores.blinkHighScoreNameEntry](../src/game/session/high-scores.ts#L79) | translated | Original body translated to named domain parameters, state and results. |
| `0000:272f` | [PlayerScore.addPackedBcdScore](../src/game/session/score.ts#L74) | translated | Original body translated to named domain parameters, state and results. |
| `0000:2767` | [drawBcdScore](../src/game/rendering/tiles.ts#L82) | translated | Original body translated to named domain parameters, state and results. |
| `0000:27d0` | [EntityAssets.resetEntityPool](../src/game/entities/assets.ts#L164) | translated | Original body translated to named domain parameters, state and results. |
| `0000:2819` | [EntityAssets.initializeEntityFromDescriptor](../src/game/entities/assets.ts#L204) | translated | Original body translated to named domain parameters, state and results. |
| `0000:2976` | [AssetActions.configureEntityAssetAndActions](../src/game/entities/asset-actions.ts#L14) | merged | Asset/action selection has explicit entity and variant parameters. |
| `0000:29f7` | [EntityAssets.selectAvailableAssetVariant](../src/game/entities/assets.ts#L144) | translated | Variant selection returns an allocation decision. |
| `0000:2a0d` | [EntityAssets.findEntityUsingAssetVariantOrGroup](../src/game/entities/assets.ts#L35) | translated | Original body translated to named domain parameters, state and results. |
| `0000:2a61` | [EntityAssets.assignAssetVariantStorageOwner](../src/game/entities/assets.ts#L64) | translated | Original body translated to named domain parameters, state and results. |
| `0000:2b05` | [EntityAssets.releaseEntityAssetStorage](../src/game/entities/assets.ts#L88) | translated | Original body translated to named domain parameters, state and results. |
| `0000:2b15` | [EntityFrames.primeZeroEntityFramePhases](../src/game/entities/frames.ts#L28) | translated | Original body translated to named domain parameters, state and results. |
| `0000:2b81` | [EntityAssets.initializeEntityFromDescriptor](../src/game/entities/assets.ts#L204) | merged | Descriptor pointer selection is an explicit local table lookup. |
| `0000:2b8d` | [returnFromFrameDescriptorHook](../docs/typescript-architecture.md) | eliminated | Original empty hook has no game effect; callers need no substitute function. |
| `0000:2ba8` | [RenderGeometry.deriveEntityAndBackgroundRenderGeometry](../src/game/entities/render-geometry.ts#L10) | translated | Original body translated to named domain parameters, state and results. |
| `0000:2e18` | [EntityMotion.advanceEntityHorizontalMotionAndFacing](../src/game/entities/motion.ts#L51) | translated | Original body translated to named domain parameters, state and results. |
| `0000:3065` | [EntityMotion.triggerRendererBoundaryResponse](../src/game/entities/motion.ts#L27) | translated | Boundary response request uses named state. |
| `0000:3213` | [copyEntityFrameTilesForward](../docs/typescript-architecture.md) | eliminated | Independent sprite images remove the packed entity tile cache and its copies. |
| `0000:3294` | [copyEntityFrameTilesMirrored](../docs/typescript-architecture.md) | eliminated | Independent sprite images remove the packed entity tile cache and its copies. |
| `0000:33c0` | [EntityFrames.updateEntitySpriteFrames](../src/game/entities/frames.ts#L15) | translated | Select independent animation images; packed tile cache construction is eliminated. |
| `0000:3487` | [EntityFrames.updateEntitySpriteFrames](../src/game/entities/frames.ts#L15) | merged | Continuation is the enclosing ordinary entity loop. |
| `0000:3493` | [EntityGeometry.findEntityForDescriptor](../src/game/entities/geometry.ts#L137) | translated | Returns a typed slot-search outcome. |
| `0000:34e0` | [EntityGeometry.candidateAcceptsInteractionAction](../src/game/entities/geometry.ts#L128) | translated | Interaction action is an explicit input. |
| `0000:351d` | [EntityGeometry.overlapsEntityInteractionHorizontally](../src/game/entities/geometry.ts#L53) | translated | Returns the collision decision. |
| `0000:3610` | [EntityGeometry.overlapsEntityInteractionVertically](../src/game/entities/geometry.ts#L107) | translated | Returns the collision decision, including original boundary quirks. |
| `0000:366e` | [EntityGeometry.measureNearAnchor](../src/game/entities/geometry.ts#L25) | translated | Returns a numeric anchor difference. |
| `0000:3692` | [EntityGeometry.measureFarAnchor](../src/game/entities/geometry.ts#L41) | translated | Returns a numeric anchor coordinate. |
| `0000:36ba` | [EntityGeometry.updateEntityFrameFromHeight](../src/game/entities/geometry.ts#L180) | translated | Height determines frame selection. |
| `0000:3fa5` | [ActorScheduler.advanceEntityActionFrames](../src/game/actors/scheduler.ts#L26) | translated | Animation phases advance through direct action methods. |
| `0000:3fe4` | [EntityAssets.removeConflictingRoleThirteenEntity](../src/game/entities/assets.ts#L125) | translated | Original role conflict removal. |
| `0000:4024` | [ActorRoster.prepareActions](../src/game/actors/registry.ts#L89) | split | The roster preserves descending order; each actor prepares its own typed request and eligibility. |
| `0000:40b3` | [PlayerActor.readSelection](../src/game/actors/player.ts#L270) | split | Physical/demo input belongs to PlayerActor; non-player selection is GameActor.readSelection over actor-owned control. |
| `0000:4172` | [EntityPool.classifyDirectionConflict](../src/game/entities/pool.ts#L273) | translated | Original body translated to named domain parameters, state and results. |
| `0000:418d` | [SceneSetup.resetStageAttackProgress](../src/game/rendering/scene/setup.ts#L32) | translated | Original body translated to named domain parameters, state and results. |
| `0000:41b5` | [EntityAssets.initializeEntityActionState](../src/game/entities/assets.ts#L188) | translated | Original body translated to named domain parameters, state and results. |
| `0000:4445` | [GameActor.advanceAnimation](../src/game/actors/game-actor.ts#L522) | merged | Each actor owns frame expiry, lifecycle requests, reaction order and behavior advancement. |
| `0000:44c7` | [Actor.advance](../src/game/actors/actor.ts#L83) | translated | Original body translated to named domain parameters, state and results. |
| `0000:45ef` | [GameActor.requestLifecycleAction](../src/game/actors/game-actor.ts#L418) | translated | Health and timeout select named behavior methods with typed lifecycle state. |
| `0000:464c` | [Actor.presentFrame](../src/game/actors/actor.ts#L117) | split | Native pose data supplies signed scene displacement or a ground placement. No shared displacement scratch or encoded operand remains. |
| `0000:469a` | [GameActor.refreshAction](../src/game/actors/game-actor.ts#L494) | split | An actor refreshes its own selection and explicit facing policy; physical input is handled by PlayerActor. |
| `0000:46c9` | [GameActor.selectFacing](../src/game/actors/game-actor.ts#L447) | split | Facing selection remains local; actor/family methods select named behaviors without numeric command lookup. |
| `0000:474a` | [GameActor.startSelection](../src/game/actors/game-actor.ts#L452) | split | Typed actor initialization returns whether the caller must select the death behavior; no nonlocal return machinery. |
| `0000:47e3` | [Actor.advance](../src/game/actors/actor.ts#L83) | split | Native actor generators replace the action-record interpreter. Ordinary loops, yield delegation and typed lifecycle requests preserve the supported action programs. |
| `0000:4c54` | [EntityPool.findFreeEntitySlot](../src/game/entities/pool.ts#L153) | translated | Original body translated to named domain parameters, state and results. |
| `0000:4c6d` | [readScriptCallback](../docs/actors.md) | eliminated | Generic callback-token dispatch has no production counterpart. Native actor routines call named rules and predicates directly. |
| `0000:4c87` | [GameActor.react](../src/game/actors/game-actor.ts#L250) | merged | Native actor-owned predicates and behavior factories replace callback tokens and a global registry. |
| `0000:4d25` | [GameActor.beforeFrame](../src/game/actors/game-actor.ts#L199) | merged | Interruptible reactions are direct predicates on actor state. The original eligibility and second-before-first ordering are retained. |
| `0000:4d55` | [GameActor.beforeFrame](../src/game/actors/game-actor.ts#L199) | merged | Always-active reactions are actor-owned native predicates and behavior factories; no callback bank exists. |
| `0000:4ef7` | [GameActor.sound](../src/game/actors/game-actor.ts#L640) | merged | Native actor sound selection retains sequence priority and same-selection retrigger rules. |
| `0000:502f` | [GameActor.setPlayerSideFromEntityProjectedX](../src/game/actors/game-actor.ts#L981) | translated | Original body translated to named domain parameters, state and results. |
| `0000:507c` | [ThrownObjectActor.copyPlayerMotionDirection](../src/game/actors/thrown-object.ts#L197) | translated | Original body translated to named domain parameters, state and results. |
| `0000:50cb` | [ThrownObjectActor.restorePlayerStaminaToTen](../src/game/actors/thrown-object.ts#L188) | translated | Original body translated to named domain parameters, state and results. |
| `0000:50d6` | [ThrownObjectActor.setRendererControlToNegativeTwo](../src/game/actors/thrown-object.ts#L193) | translated | Original body translated to named domain parameters, state and results. |
| `0000:50dc` | [ThrownObjectActor.compareEntityHeightWithSeventy](../src/game/actors/thrown-object.ts#L176) | translated | Original body translated to named domain parameters, state and results. |
| `0000:50e3` | [SpeechBubbleActor.setEntityHeightToOneHundredFortyThree](../src/game/actors/speech-bubble.ts#L62) | translated | Original body translated to named domain parameters, state and results. |
| `0000:50ea` | [SpeechBubbleActor.placeEntityTwentyFourXUnitsAfterPlayer](../src/game/actors/speech-bubble.ts#L66) | translated | Original body translated to named domain parameters, state and results. |
| `0000:5199` | [BulldogActor.triggerEntityTimeoutAction](../src/game/actors/bulldog.ts#L64) | translated | Original body translated to named domain parameters, state and results. |
| `0000:5239` | [PlayerActor.comparePlayerTargetWithBulldog](../src/game/actors/player.ts#L1220) | translated | Original body translated to named domain parameters, state and results. |
| `0000:52a1` | [PlayerActor.targetRoleIsFatty](../src/game/actors/player.ts#L1216) | translated | Meaningful boolean replaces carry output. |
| `0000:52b3` | [CombatantActor.currentRoleIsFatty](../src/game/actors/combatant.ts#L639) | translated | Meaningful boolean replaces carry output. |
| `0000:5360` | [CombatantActor.entityStaminaIsNonpositive](../src/game/actors/combatant.ts#L630) | translated | Typed stamina/decision result. |
| `0000:541d` | [GameActor.compareLinkedEntityCommand](../src/game/actors/game-actor.ts#L991) | translated | Original body translated to named domain parameters, state and results. |
| `0000:5497` | [CombatantActor.restoreMusicAfterSequenceTwenty](../src/game/actors/combatant.ts#L643) | translated | Original body translated to named domain parameters, state and results. |
| `0000:54bb` | [PlayerActor.selectInteractionDamage](../src/game/actors/player.ts#L1232) | translated | Original body translated to named domain parameters, state and results. |
| `0000:55bd` | [PlayerActor.increaseEntityHeightByThirtyTwo](../src/game/actors/player.ts#L1162) | translated | Original body translated to named domain parameters, state and results. |
| `0000:55c9` | [PlayerActor.decreaseEntityHeightByThirtyTwo](../src/game/actors/player.ts#L1174) | translated | Original body translated to named domain parameters, state and results. |
| `0000:5609` | [GameActor.increaseJumpMomentum](../src/game/actors/game-actor.ts#L972) | translated | Original body translated to named domain parameters, state and results. |
| `0000:5617` | [PlayerActor.compareJumpMomentumWithLongJumpThreshold](../src/game/actors/player.ts#L1195) | translated | Original body translated to named domain parameters, state and results. |
| `0000:561d` | [PlayerActor.compareJumpMomentumWithMaximum](../src/game/actors/player.ts#L1207) | translated | Original body translated to named domain parameters, state and results. |
| `0000:5706` | [PlayerActor.compareFacingAdjustedPlayerCommand](../src/game/actors/player.ts#L1238) | translated | Original body translated to named domain parameters, state and results. |
| `0000:5787` | [GameActor.linkedRecoveryReady](../src/game/actors/game-actor.ts#L294) | translated | Original body translated to named domain parameters, state and results. |
| `0000:584b` | [GameActor.linkedRecoveryIdle](../src/game/actors/game-actor.ts#L313) | translated | Original body translated to named domain parameters, state and results. |
| `0000:5867` | [CombatantActor.saveEntityInterruptedAssetVariant](../src/game/actors/combatant.ts#L659) | translated | Original body translated to named domain parameters, state and results. |
| `0000:5870` | [GameActor.restoreEntityInterruptedAssetVariant](../src/game/actors/game-actor.ts#L1006) | translated | Original body translated to named domain parameters, state and results. |
| `0000:587e` | [GameActor.selectEntityAssetActionAndComparePlayerFacing](../src/game/actors/game-actor.ts#L1056) | translated | Original body translated to named domain parameters, state and results. |
| `0000:5894` | [CombatantActor.clearSceneBoundaryResponse](../src/game/actors/combatant.ts#L614) | translated | Original body translated to named domain parameters, state and results. |
| `0000:589a` | [CombatantActor.markSceneBoundaryResponse](../src/game/actors/combatant.ts#L618) | translated | Original body translated to named domain parameters, state and results. |
| `0000:58a0` | [CombatantActor.useNormalBoundaryMode](../src/game/actors/combatant.ts#L622) | translated | Original body translated to named domain parameters, state and results. |
| `0000:58a7` | [CombatantActor.useReactiveBoundaryMode](../src/game/actors/combatant.ts#L626) | translated | Original body translated to named domain parameters, state and results. |
| `0000:5938` | [GorillaActor.enableLinkedCommandBypass](../src/game/actors/gorilla.ts#L230) | translated | Original body translated to named domain parameters, state and results. |
| `0000:593e` | [GorillaActor.disableLinkedCommandBypass](../src/game/actors/gorilla.ts#L234) | translated | Original body translated to named domain parameters, state and results. |
| `0000:5945` | [GorillaAttackActor.compareLinkedCommandUnlessBypassed](../src/game/actors/gorilla-attack.ts#L81) | translated | Original body translated to named domain parameters, state and results. |
| `0000:59a9` | [GorillaActor.setRendererResponseToFive](../src/game/actors/gorilla.ts#L238) | translated | Original body translated to named domain parameters, state and results. |
| `0000:59ec` | [GorillaActor.comparePlayerHorizontalDistanceWithFortyFive](../src/game/actors/gorilla.ts#L242) | translated | Original body translated to named domain parameters, state and results. |
| `0000:5a03` | [GorillaActor.comparePlayerHorizontalDistanceWithThirtyThree](../src/game/actors/gorilla.ts#L256) | translated | Original body translated to named domain parameters, state and results. |
| `0000:5a52` | [GameActor.copyLinkedMovementFacing](../src/game/actors/game-actor.ts#L1017) | translated | Original body translated to named domain parameters, state and results. |
| `0000:5a67` | [GameActor.chooseRandomHeightPhase](../src/game/actors/game-actor.ts#L1025) | translated | Original body translated to named domain parameters, state and results. |
| `0000:5a74` | [EffectActor.applyRandomHeightOffsetAndResetMotionPhase](../src/game/actors/effect.ts#L117) | translated | Original body translated to named domain parameters, state and results. |
| `0000:5a91` | [EffectActor.compareEntityHeightWithTwenty](../src/game/actors/effect.ts#L105) | translated | Original body translated to named domain parameters, state and results. |
| `0000:5a98` | [GameActor.selectEntityAssetActionWithRendererFlag](../src/game/actors/game-actor.ts#L1068) | translated | Original body translated to named domain parameters, state and results. |
| `0000:5b8b` | [GameActor.saveCurrentAction](../src/game/actors/game-actor.ts#L258) | translated | Saved script and branch decision replace implicit flag output. |
| `0000:5c3a` | [ScalperBaseActor.compareLinkSlotWithOneThenClearIt](../src/game/actors/scalper-base.ts#L135) | translated | Original body translated to named domain parameters, state and results. |
| `0000:5c47` | [ScalperBaseActor.advanceLinkForNearPlayerOutsideCenterBand](../src/game/actors/scalper-base.ts#L150) | translated | Original body translated to named domain parameters, state and results. |
| `0000:5c71` | [ScalperBaseActor.hasTimeoutEvent](../src/game/actors/scalper-base.ts#L146) | translated | Original body translated to named domain parameters, state and results. |
| `0000:5c7a` | [ScalperBaseActor.clearLinkAndConditionallyPlaceEntityOnRight](../src/game/actors/scalper-base.ts#L175) | translated | Original body translated to named domain parameters, state and results. |
| `0000:5c9b` | [compareEntityCallbackLatchWithOne](../docs/actors.md) | eliminated | The original pure comparison has no consumed result or side effect at its callers; the ignored carrier probe is eliminated. |
| `0000:5cca` | [GrannyActor.selectRewardChance](../src/game/actors/granny.ts#L190) | translated | Original body translated to named domain parameters, state and results. |
| `0000:5cf6` | [GrannyActor.recordBonusProgress](../src/game/actors/granny.ts#L202) | translated | Original body translated to named domain parameters, state and results. |
| `0000:5d2d` | [GrannyActor.spendBonusProgress](../src/game/actors/granny.ts#L216) | translated | Original body translated to named domain parameters, state and results. |
| `0000:5e2d` | [KarateGuyActor.linkedActorAllowsFollowup](../src/game/actors/karate-guy.ts#L186) | merged | Linked target eligibility is an explicit selection policy, including input and impact recovery states. |
| `0000:5e3d` | [KarateGuyActor.linkedActorAllowsFollowup](../src/game/actors/karate-guy.ts#L186) | merged | The shared follow-up policy replaces the second comparison against encoded action bits. |
| `0000:5eb5` | [CombatantActor.comparePlayerHorizontalDistanceWithStageMargin](../src/game/actors/combatant.ts#L663) | translated | Original body translated to named domain parameters, state and results. |
| `0000:5f73` | [GameActor.saveWhenFacingChanges](../src/game/actors/game-actor.ts#L277) | translated | Original body translated to named domain parameters, state and results. |
| `0000:5f8b` | [GameActor.snapshotFacingAndSuppressBoundaryMode](../src/game/actors/game-actor.ts#L1033) | translated | Original body translated to named domain parameters, state and results. |
| `0000:5f9a` | [GameActor.saveFixedAction](../src/game/actors/game-actor.ts#L273) | translated | Original body translated to named domain parameters, state and results. |
| `0000:5fa6` | [EffectActor.beginRecovery](../src/game/actors/effect.ts#L131) | translated | Recovery owns a saved position and positive tick countdown. |
| `0000:5fba` | [EffectActor.restartRecoveryCountdown](../src/game/actors/effect.ts#L138) | translated | Restart the recovery countdown at eleven ticks. |
| `0000:5fc0` | [EffectActor.advanceRecovery](../src/game/actors/effect.ts#L142) | translated | Restore position and return a named completion result. |
| `0000:6000` | [PlayerActor.testEntityStaminaAtLeastOne](../src/game/actors/player.ts#L1186) | translated | Original body translated to named domain parameters, state and results. |
| `0000:60fa` | [GameActor.comparePlayerHorizontalDistanceWithStageThreshold](../src/game/actors/game-actor.ts#L1038) | translated | Original body translated to named domain parameters, state and results. |
| `0000:6245` | [GameActor.clearBoundaryModeAndCheckExitBand](../src/game/actors/game-actor.ts#L1049) | translated | Original body translated to named domain parameters, state and results. |
| `0000:626d` | [CombatantActor.compareEntityXWithWrapDependentLimit](../src/game/actors/combatant.ts#L677) | translated | Original body translated to named domain parameters, state and results. |
| `0000:64c1` | [GameAudio.advanceSoundSequencer](../src/game/audio/tracks.ts#L537) | translated | Direct music/effect sequencing. |
| `0000:68d3` | [GameAudio.resetVoiceParameters](../src/game/audio/tracks.ts#L171) | translated | Named sound domain operation; packed track layout is an asset codec detail. |
| `0000:68e0` | [GameAudio.resetSoundTrack](../src/game/audio/tracks.ts#L181) | translated | Named sound domain operation; packed track layout is an asset codec detail. |
| `0000:693d` | [GameAudio.resetSoundTracksInSelectedRange](../src/game/audio/tracks.ts#L204) | translated | Original body translated to named domain parameters, state and results. |
| `0000:695e` | [GameAudio.advanceSoundTrackCommands](../src/game/audio/tracks.ts#L482) | merged | Four original track commands use ordinary handlers. |
| `0000:69bc` | [GameAudio.loadSoundInstrumentDefinition](../src/game/audio/tracks.ts#L210) | translated | Original body translated to named domain parameters, state and results. |
| `0000:6a7a` | [GameAudio.advanceSoundPitchGlide](../src/game/audio/tracks.ts#L270) | translated | Original body translated to named domain parameters, state and results. |
| `0000:6b55` | [GameAudio.restartPitchVibratoWhenTargetChanges](../src/game/audio/tracks.ts#L341) | translated | Original body translated to named domain parameters, state and results. |
| `0000:6b7e` | [GameAudio.advanceSoundPitchVibrato](../src/game/audio/tracks.ts#L331) | translated | Original body translated to named domain parameters, state and results. |
| `0000:7ad6` | [BadstrGame.pollKey](../src/game/controller.ts#L134) | merged | Input thunk eliminated. |
| `0000:7ad9` | [SceneFrames.renderEntitySceneAndPaceFrame](../src/game/rendering/scene/frame.ts#L254) | merged | Render thunk eliminated. |
| `0000:7add` | [BadstrGame.invalidateTiles](../src/game/controller.ts#L95) | merged | Inline rectangle becomes an ordinary argument. |
| `0000:7ae0` | [BadstrGame.invalidateTiles](../src/game/controller.ts#L95) | merged | Interior entry merges into ordinary invalidation. |
| `0000:7ae7` | [SceneFrames.renderEntitySceneAndPaceFrame](../src/game/rendering/scene/frame.ts#L254) | translated | Original body translated to named domain parameters, state and results. |
| `0000:7ec9` | [SceneRenderer.renderClippedEntityBackgroundRectangle](../src/game/rendering/scene/renderer.ts#L400) | translated | Original body translated to named domain parameters, state and results. |
| `0000:7f15` | [GameTiming.paceGameFrame](../src/game/clock.ts#L57) | translated | Original body translated to named domain parameters, state and results. |
| `0000:7fcb` | [SceneRenderer.composeEntitySpritesInCurrentRectangle](../src/game/rendering/scene/renderer.ts#L327) | translated | Original body translated to named domain parameters, state and results. |
| `0000:8085` | [SceneRenderer.flushAccumulatedSceneRectangle](../src/game/rendering/scene/renderer.ts#L317) | translated | Original body translated to named domain parameters, state and results. |
| `0000:809e` | [SceneRenderer.flushNonemptyRectangleWithinScreenWidth](../src/game/rendering/scene/renderer.ts#L312) | translated | Original body translated to named domain parameters, state and results. |
| `0000:80c1` | [SceneRenderer.alignRendererRegionsAndCollectDirtyBits](../src/game/rendering/scene/renderer.ts#L418) | translated | Original body translated to named domain parameters, state and results. |
| `0000:8107` | [SceneRenderer.scrollVideoWorkBufferRowAddresses](../src/game/rendering/scene/renderer.ts#L435) | translated | Explicit work-buffer row table. |
| `0000:823e` | [BadstrGame.pollKey](../src/game/controller.ts#L134) | merged | Input thunk eliminated. |
| `0000:8242` | [Actor.advance](../src/game/actors/actor.ts#L83) | merged | BackgroundBands holds direct phase method references. |
| `0000:824e` | [saveLowDispatchRegisters](../docs/typescript-architecture.md) | eliminated | Saved temporary values become ordinary locals and explicit typed parameters/results. |
| `0000:8257` | [restoreLowDispatchRegistersAndClearHighBytes](../docs/typescript-architecture.md) | eliminated | Saved temporary values become ordinary locals and explicit typed parameters/results. |
| `0000:8264` | [BadstrGame.invalidateTiles](../src/game/controller.ts#L95) | merged | Embedded rectangle words become explicit rectangle fields. |
| `0000:8280` | [SceneFrames.resetDirtyRectangleToEmpty](../src/game/rendering/scene/frame.ts#L23) | translated | Original body translated to named domain parameters, state and results. |
| `0000:8290` | [SceneFrames.includeCurrentRectangleInBounds](../src/game/rendering/scene/frame.ts#L27) | translated | Original body translated to named domain parameters, state and results. |
| `0000:82e2` | [SceneFrames.shakeSceneAndPlayNoise](../src/game/rendering/scene/frame.ts#L229) | merged | Four-row shake is an ordinary rows argument. |
| `0000:82ee` | [SceneFrames.shakeSceneAndPlayNoise](../src/game/rendering/scene/frame.ts#L229) | translated | Original body translated to named domain parameters, state and results. |
| `0000:8332` | [SpeakerMixer.playNoiseBurst](../src/game/audio/speaker.ts#L24) | merged | Sound thunk becomes a native noise request. |
| `0000:8336` | [waitNominalSecondsOrKey](../src/game/clock.ts#L29) | translated | Original body translated to named domain parameters, state and results. |
| `0000:834c` | [BadstrGame.run](../src/game/controller.ts#L188) | platform-adapter | Startup uses asset, video, clock and input adapters. |
| `0000:83da` | [BadstrGame.run](../src/game/controller.ts#L188) | merged | Resource loads and title setup use direct named methods. |
| `0000:845d` | [loadResourceByIndex](../docs/platform-profiles.md) | outside-browser-profile | DOS filename/index loading, filesystem errors and key waits are outside the bundled browser profile. BrowserGame validates embedded BMP artwork; startup initializes rendering owners directly. Frozen loader/startup evidence remains offline. |
| `0000:8485` | [SceneSetup.prepareTitleTilePlanes](../src/game/rendering/scene/setup.ts#L147) | translated | Original body translated to named domain parameters, state and results. |
| `0000:8901` | [SceneRenderer.renderAndFlushEnabledRectangle](../src/game/rendering/scene/renderer.ts#L287) | split | Embedded BMP artwork is initialized by BrowserGame; rendering takes an explicit rectangle. |
| `0000:892d` | [SceneRenderer.renderAndFlushEnabledRectangle](../src/game/rendering/scene/renderer.ts#L287) | merged | Inline argument words become a rectangle object. |
| `0000:8948` | [SceneRenderer.renderUnionOfRegionBounds](../src/game/rendering/scene/renderer.ts#L520) | translated | Original body translated to named domain parameters, state and results. |
| `0000:894f` | [SceneRenderer.initializeAndCollectRegionBounds](../src/game/rendering/scene/renderer.ts#L515) | translated | Original body translated to named domain parameters, state and results. |
| `0000:8967` | [SceneRenderer.collectDirtyRendererRegionBounds](../src/game/rendering/scene/renderer.ts#L466) | translated | Original body translated to named domain parameters, state and results. |
| `0000:8a4f` | [SceneRenderer.renderAndFlushEnabledRectangle](../src/game/rendering/scene/renderer.ts#L287) | translated | Original body translated to named domain parameters, state and results. |
| `0000:8a9e` | [SceneRenderer.prepareAndRenderTileRectangle](../src/game/rendering/scene/renderer.ts#L217) | translated | Original body translated to named domain parameters, state and results. |
| `0000:8bf2` | [SceneRenderer.flushCurrentRectangle](../src/game/rendering/scene/renderer.ts#L306) | platform-adapter | CGA and EGA profiles use their original rendering paths with explicit buffers. |
| `0000:8c14` | [convertGameportToKeyMask](../docs/platform-profiles.md) | outside-browser-profile | Original joystick or Tandy hardware path is outside the browser CGA/EGA keyboard profiles. |
| `0000:8c5a` | [measureGameportAxes](../docs/platform-profiles.md) | outside-browser-profile | Original joystick or Tandy hardware path is outside the browser CGA/EGA keyboard profiles. |
| `0000:8c97` | [calibrateGameport](../docs/platform-profiles.md) | outside-browser-profile | Original joystick or Tandy hardware path is outside the browser CGA/EGA keyboard profiles. |
| `0000:8cdc` | [BadstrGame.run](../src/game/controller.ts#L188) | platform-adapter | Browser initialization replaces DOS memory/vector/device installation. |
| `0000:8d36` | [SpeakerMixer.playNoiseBurst](../src/game/audio/speaker.ts#L24) | platform-adapter | Native Web Audio noise replaces the DOS gate sequence. |
| `0000:8d91` | [BadstrGame.serviceSoundTimer](../src/game/controller.ts#L105) | platform-adapter | Clock ticks call the original sequencer twice and mixer once. |
| `0000:8dd6` | [SpeakerMixer.mixVirtualVoicesToSpeaker](../src/game/audio/speaker.ts#L34) | translated | Original body translated to named domain parameters, state and results. |
| `0000:8e9c` | [BrowserGame.playTone](../src/game.ts#L272) | platform-adapter | Native oscillator frequency replaces period programming. |
| `0000:8eaf` | [BrowserGame.silence](../src/game.ts#L280) | platform-adapter | Native gain control replaces speaker gating. |
| `0000:8eb6` | [GameKeyboard.pollKeysAndHotkeys](../src/game/input/keyboard.ts#L71) | translated | Drain buffered presses in order, toggle audio, filter menu digits or exit on Ctrl-X. The result carries a character or physical key name. |
| `0000:8f32` | [BrowserGame](../src/game.ts#L1) | platform-adapter | BrowserGame owns keyboard listeners, monotonic time, canvas and native Web Audio. |
| `0000:8f61` | [GameKeyboard.press](../src/game/input/keyboard.ts#L42) | split | Physical press and release update the shared control bits and last key event. BrowserGame delivers keys and releases them on blur. Port reads, reset bytes and interrupt chaining stay in the reference. |
| `0000:8fd0` | [BadstrGame.stop](../src/game/controller.ts#L151) | platform-adapter | Stop plus browser disposal release input, clock and speaker. |
| `0000:8fec` | [waitTimerTickChanges](../src/game/clock.ts#L14) | translated | Timer waiting uses GameClock. |
| `0000:901a` | [stepPollingRandom](../docs/typescript-architecture.md) | eliminated | Keyboard polling no longer advances an unused hardware noise seed. |
| `0000:9032` | [buildResourceFilename](../docs/platform-profiles.md) | outside-browser-profile | DOS filename/index loading, filesystem errors and key waits are outside the bundled browser profile. BrowserGame validates embedded BMP artwork; startup initializes rendering owners directly. Frozen loader/startup evidence remains offline. |
| `0000:9052` | [readResourceWithDos](../docs/platform-profiles.md) | outside-browser-profile | DOS filename/index loading, filesystem errors and key waits are outside the bundled browser profile. BrowserGame validates embedded BMP artwork; startup initializes rendering owners directly. Frozen loader/startup evidence remains offline. |
| `0000:90a0` | [BrowserGame](../src/game.ts#L1) | platform-adapter | The browser selects the original CGA or EGA rendering profile with keyboard controls. |
| `0000:9226` | [drawCgaSpans](../src/game/rendering/raster/cga-spans.ts#L6) | platform-adapter | CGA/EGA span drawing is bound directly to the chosen backend; no numeric executable pointer. |
| `0000:9247` | [SpriteRenderer.paintSprite](../src/game/rendering/sprites/renderer.ts#L21) | translated | Clip independent bitmap rows; no RLE directory or linked row table. |
| `0000:94c7` | [drawCgaSpans](../src/game/rendering/raster/cga-spans.ts#L6) | translated | Typed span lists replace stack-built records. |
| `0000:9583` | [EgaRenderer.drawEgaSpans](../src/game/rendering/raster/ega.ts#L236) | translated | Original EGA span masks and color lookup become indexed-color drawing. |
| `0000:9643` | [drawTandyStackSpans](../docs/platform-profiles.md) | outside-browser-profile | Original joystick or Tandy hardware path is outside the browser CGA/EGA keyboard profiles. |
| `0000:9734` | [CgaRenderer.initializeCgaVideoWorkBuffers](../src/game/rendering/raster/cga.ts#L24) | translated | Original body translated to named domain parameters, state and results. |
| `0000:9782` | [CgaRenderer.renderCgaRectangleIntoWorkBuffer](../src/game/rendering/raster/cga.ts#L74) | translated | Original body translated to named domain parameters, state and results. |
| `0000:9aaf` | [CgaRenderer.copyCgaRectangleToVideo](../src/game/rendering/raster/cga.ts#L254) | translated | Original body translated to named domain parameters, state and results. |
| `0000:a162` | [EgaRenderer.initializeEgaVideoWorkBuffers](../src/game/rendering/raster/ega.ts#L56) | translated | Original body translated to named domain parameters, state and results. |
| `0000:a201` | [EgaRenderer.renderEgaRectangleIntoWorkBuffer](../src/game/rendering/raster/ega.ts#L68) | translated | Original body translated to named domain parameters, state and results. |
| `0000:a486` | [EgaRenderer.copyEgaRectangleToVideo](../src/game/rendering/raster/ega.ts#L208) | translated | Original body translated to named domain parameters, state and results. |
| `0000:a516` | [initializeTandyVideoIfAvailable](../docs/platform-profiles.md) | outside-browser-profile | Original joystick or Tandy hardware path is outside the browser CGA/EGA keyboard profiles. |
| `0000:a5f2` | [renderTandyRectangleIntoWorkBuffer](../docs/platform-profiles.md) | outside-browser-profile | Original joystick or Tandy hardware path is outside the browser CGA/EGA keyboard profiles. |
| `0000:a8aa` | [copyTandyRectangleToVideo](../docs/platform-profiles.md) | outside-browser-profile | Original joystick or Tandy hardware path is outside the browser CGA/EGA keyboard profiles. |
| `0a97:0000` | [legacyFarVerifyEmbeddedBlocks](../docs/platform-profiles.md) | outside-browser-profile | Original DOS media/signature and disk services are preserved as executable evidence; the browser initializes embedded BMP artwork and typed layout metadata. |
| `0a97:0014` | [legacyFarCheckPatchedMediaRecords](../docs/platform-profiles.md) | outside-browser-profile | Original DOS media/signature and disk services are preserved as executable evidence; the browser initializes embedded BMP artwork and typed layout metadata. |
| `0a97:0028` | [legacyFarReadOneDiskSector](../docs/platform-profiles.md) | outside-browser-profile | Original DOS media/signature and disk services are preserved as executable evidence; the browser initializes embedded BMP artwork and typed layout metadata. |
| `0a97:003c` | [legacyFarWriteOneDiskSector](../docs/platform-profiles.md) | outside-browser-profile | Original DOS media/signature and disk services are preserved as executable evidence; the browser initializes embedded BMP artwork and typed layout metadata. |
| `0a97:0050` | [legacyReadOneDiskSector](../docs/platform-profiles.md) | outside-browser-profile | Original DOS media/signature and disk services are preserved as executable evidence; the browser initializes embedded BMP artwork and typed layout metadata. |
| `0a97:0061` | [legacyInvokeBiosSectorRead](../docs/platform-profiles.md) | outside-browser-profile | Original DOS media/signature and disk services are preserved as executable evidence; the browser initializes embedded BMP artwork and typed layout metadata. |
| `0a97:0076` | [legacyWriteOneDiskSector](../docs/platform-profiles.md) | outside-browser-profile | Original DOS media/signature and disk services are preserved as executable evidence; the browser initializes embedded BMP artwork and typed layout metadata. |
| `0a97:0087` | [legacyInvokeBiosSectorWrite](../docs/platform-profiles.md) | outside-browser-profile | Original DOS media/signature and disk services are preserved as executable evidence; the browser initializes embedded BMP artwork and typed layout metadata. |
| `0a97:009c` | [legacyCheckPatchedMediaRecords](../docs/platform-profiles.md) | outside-browser-profile | Original DOS media/signature and disk services are preserved as executable evidence; the browser initializes embedded BMP artwork and typed layout metadata. |
| `0a97:00bf` | [legacyDiskBlockVerificationContinuation](../docs/platform-profiles.md) | outside-browser-profile | Original DOS media/signature and disk services are preserved as executable evidence; the browser initializes embedded BMP artwork and typed layout metadata. |
| `0a97:01bb` | [legacyCompareSignatureBlocks](../docs/platform-profiles.md) | outside-browser-profile | Original DOS media/signature and disk services are preserved as executable evidence; the browser initializes embedded BMP artwork and typed layout metadata. |
| `0a97:01ed` | [legacyLocateEmbeddedBlockTable](../docs/platform-profiles.md) | outside-browser-profile | Original DOS media/signature and disk services are preserved as executable evidence; the browser initializes embedded BMP artwork and typed layout metadata. |
| `0a97:01f0` | [legacyConsumeTableLocatorReturnWord](../docs/platform-profiles.md) | outside-browser-profile | Original DOS media/signature and disk services are preserved as executable evidence; the browser initializes embedded BMP artwork and typed layout metadata. |
| `0a97:0235` | [legacyChainBiosDiskInterrupt](../docs/platform-profiles.md) | outside-browser-profile | Original DOS media/signature and disk services are preserved as executable evidence; the browser initializes embedded BMP artwork and typed layout metadata. |
| `0a97:0243` | [legacyReadSectorAndCopySignatureBytes](../docs/platform-profiles.md) | outside-browser-profile | Original DOS media/signature and disk services are preserved as executable evidence; the browser initializes embedded BMP artwork and typed layout metadata. |
| `0a97:026f` | [legacyPrepareAndPassInlineFilename](../docs/platform-profiles.md) | outside-browser-profile | Original DOS media/signature and disk services are preserved as executable evidence; the browser initializes embedded BMP artwork and typed layout metadata. |
| `0a97:0286` | [legacyConsumeFilenameAndCheckPatchedRecords](../docs/platform-profiles.md) | outside-browser-profile | Original DOS media/signature and disk services are preserved as executable evidence; the browser initializes embedded BMP artwork and typed layout metadata. |
| `0a97:02a5` | [legacyChainDosInterrupt](../docs/platform-profiles.md) | outside-browser-profile | Original DOS media/signature and disk services are preserved as executable evidence; the browser initializes embedded BMP artwork and typed layout metadata. |
| `0a97:0524` | [legacyPreparePatchedDirectoryRecords](../docs/platform-profiles.md) | outside-browser-profile | Original DOS media/signature and disk services are preserved as executable evidence; the browser initializes embedded BMP artwork and typed layout metadata. |
| `0a97:0569` | [legacyVerifyEmbeddedBlocksAndTranslateResult](../docs/platform-profiles.md) | outside-browser-profile | Original DOS media/signature and disk services are preserved as executable evidence; the browser initializes embedded BMP artwork and typed layout metadata. |
| `0a97:0617` | [legacyTranslateVerificationCode](../docs/platform-profiles.md) | outside-browser-profile | Original DOS media/signature and disk services are preserved as executable evidence; the browser initializes embedded BMP artwork and typed layout metadata. |
