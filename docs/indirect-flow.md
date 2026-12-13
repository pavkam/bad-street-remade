# Indirect control flow

This list includes dispatch tables, callback slots, continuation pointers, chained DOS handlers, and return addresses saved in globals. Classify these before translating control flow. Some targets remain dynamic by design; tables with recovered entries still need index-bound validation.

| Site | Owner | Instruction | Recovered target | Containing function |
| --- | --- | --- | --- | --- |
| `0000:10e7` | [StageDirector.advanceEncounters](../src/game/world/stage.ts) | `jmp word ptr [bx + 0x10eb]` | 0000:127f | [StageDirector.advanceEncounters](../src/game/world/stage.ts) |
| `0000:10e7` | [StageDirector.advanceEncounters](../src/game/world/stage.ts) | `jmp word ptr [bx + 0x10eb]` | 0000:111c | [StageDirector.advanceEncounters](../src/game/world/stage.ts) |
| `0000:10e7` | [StageDirector.advanceEncounters](../src/game/world/stage.ts) | `jmp word ptr [bx + 0x10eb]` | 0000:11b7 | [StageDirector.advanceEncounters](../src/game/world/stage.ts) |
| `0000:10e7` | [StageDirector.advanceEncounters](../src/game/world/stage.ts) | `jmp word ptr [bx + 0x10eb]` | 0000:1135 | [StageDirector.advanceEncounters](../src/game/world/stage.ts) |
| `0000:10e7` | [StageDirector.advanceEncounters](../src/game/world/stage.ts) | `jmp word ptr [bx + 0x10eb]` | 0000:1155 | [StageDirector.advanceEncounters](../src/game/world/stage.ts) |
| `0000:10e7` | [StageDirector.advanceEncounters](../src/game/world/stage.ts) | `jmp word ptr [bx + 0x10eb]` | 0000:1212 | [StageDirector.advanceEncounters](../src/game/world/stage.ts) |
| `0000:10e7` | [StageDirector.advanceEncounters](../src/game/world/stage.ts) | `jmp word ptr [bx + 0x10eb]` | 0000:116f | [StageDirector.advanceEncounters](../src/game/world/stage.ts) |
| `0000:10e7` | [StageDirector.advanceEncounters](../src/game/world/stage.ts) | `jmp word ptr [bx + 0x10eb]` | 0000:128f | [StageDirector.advanceEncounters](../src/game/world/stage.ts) |
| `0000:10e7` | [StageDirector.advanceEncounters](../src/game/world/stage.ts) | `jmp word ptr [bx + 0x10eb]` | 0000:110c | [StageDirector.advanceEncounters](../src/game/world/stage.ts) |
| `0000:10e7` | [StageDirector.advanceEncounters](../src/game/world/stage.ts) | `jmp word ptr [bx + 0x10eb]` | 0000:11cd | [StageDirector.advanceEncounters](../src/game/world/stage.ts) |
| `0000:10e7` | [StageDirector.advanceEncounters](../src/game/world/stage.ts) | `jmp word ptr [bx + 0x10eb]` | 0000:1126 | [StageDirector.advanceEncounters](../src/game/world/stage.ts) |
| `0000:10e7` | [StageDirector.advanceEncounters](../src/game/world/stage.ts) | `jmp word ptr [bx + 0x10eb]` | 0000:1144 | [StageDirector.advanceEncounters](../src/game/world/stage.ts) |
| `0000:10e7` | [StageDirector.advanceEncounters](../src/game/world/stage.ts) | `jmp word ptr [bx + 0x10eb]` | 0000:1105 | [StageDirector.advanceEncounters](../src/game/world/stage.ts) |
| `0000:1b19` | [BackgroundWorld.paintBackgroundOverlayColumns](../src/game/world/background.ts) | `jmp word ptr [si + 0x1c3a]` | 0000:1bdd | [BackgroundWorld.paintBackgroundOverlayColumns](../src/game/world/background.ts) |
| `0000:1b19` | [BackgroundWorld.paintBackgroundOverlayColumns](../src/game/world/background.ts) | `jmp word ptr [si + 0x1c3a]` | 0000:1b9d | [BackgroundWorld.paintBackgroundOverlayColumns](../src/game/world/background.ts) |
| `0000:1b19` | [BackgroundWorld.paintBackgroundOverlayColumns](../src/game/world/background.ts) | `jmp word ptr [si + 0x1c3a]` | 0000:1b5d | [BackgroundWorld.paintBackgroundOverlayColumns](../src/game/world/background.ts) |
| `0000:1b19` | [BackgroundWorld.paintBackgroundOverlayColumns](../src/game/world/background.ts) | `jmp word ptr [si + 0x1c3a]` | 0000:1b1d | [BackgroundWorld.paintBackgroundOverlayColumns](../src/game/world/background.ts) |
| `0000:1b19` | [BackgroundWorld.paintBackgroundOverlayColumns](../src/game/world/background.ts) | `jmp word ptr [si + 0x1c3a]` | 0000:1c19 | [BackgroundWorld.paintBackgroundOverlayColumns](../src/game/world/background.ts) |
| `0000:1b19` | [BackgroundWorld.paintBackgroundOverlayColumns](../src/game/world/background.ts) | `jmp word ptr [si + 0x1c3a]` | 0000:1b53 | [BackgroundWorld.paintBackgroundOverlayColumns](../src/game/world/background.ts) |
| `0000:1b19` | [BackgroundWorld.paintBackgroundOverlayColumns](../src/game/world/background.ts) | `jmp word ptr [si + 0x1c3a]` | 0000:1c0f | [BackgroundWorld.paintBackgroundOverlayColumns](../src/game/world/background.ts) |
| `0000:1b19` | [BackgroundWorld.paintBackgroundOverlayColumns](../src/game/world/background.ts) | `jmp word ptr [si + 0x1c3a]` | 0000:1bcf | [BackgroundWorld.paintBackgroundOverlayColumns](../src/game/world/background.ts) |
| `0000:1b19` | [BackgroundWorld.paintBackgroundOverlayColumns](../src/game/world/background.ts) | `jmp word ptr [si + 0x1c3a]` | 0000:1b8f | [BackgroundWorld.paintBackgroundOverlayColumns](../src/game/world/background.ts) |
| `0000:1b19` | [BackgroundWorld.paintBackgroundOverlayColumns](../src/game/world/background.ts) | `jmp word ptr [si + 0x1c3a]` | 0000:1c05 | [BackgroundWorld.paintBackgroundOverlayColumns](../src/game/world/background.ts) |
| `0000:1b19` | [BackgroundWorld.paintBackgroundOverlayColumns](../src/game/world/background.ts) | `jmp word ptr [si + 0x1c3a]` | 0000:1bc5 | [BackgroundWorld.paintBackgroundOverlayColumns](../src/game/world/background.ts) |
| `0000:1b19` | [BackgroundWorld.paintBackgroundOverlayColumns](../src/game/world/background.ts) | `jmp word ptr [si + 0x1c3a]` | 0000:1b85 | [BackgroundWorld.paintBackgroundOverlayColumns](../src/game/world/background.ts) |
| `0000:1b19` | [BackgroundWorld.paintBackgroundOverlayColumns](../src/game/world/background.ts) | `jmp word ptr [si + 0x1c3a]` | 0000:1b45 | [BackgroundWorld.paintBackgroundOverlayColumns](../src/game/world/background.ts) |
| `0000:1b19` | [BackgroundWorld.paintBackgroundOverlayColumns](../src/game/world/background.ts) | `jmp word ptr [si + 0x1c3a]` | 0000:1bfb | [BackgroundWorld.paintBackgroundOverlayColumns](../src/game/world/background.ts) |
| `0000:1b19` | [BackgroundWorld.paintBackgroundOverlayColumns](../src/game/world/background.ts) | `jmp word ptr [si + 0x1c3a]` | 0000:1bbb | [BackgroundWorld.paintBackgroundOverlayColumns](../src/game/world/background.ts) |
| `0000:1b19` | [BackgroundWorld.paintBackgroundOverlayColumns](../src/game/world/background.ts) | `jmp word ptr [si + 0x1c3a]` | 0000:1b7b | [BackgroundWorld.paintBackgroundOverlayColumns](../src/game/world/background.ts) |
| `0000:1b19` | [BackgroundWorld.paintBackgroundOverlayColumns](../src/game/world/background.ts) | `jmp word ptr [si + 0x1c3a]` | 0000:1b3b | [BackgroundWorld.paintBackgroundOverlayColumns](../src/game/world/background.ts) |
| `0000:1b19` | [BackgroundWorld.paintBackgroundOverlayColumns](../src/game/world/background.ts) | `jmp word ptr [si + 0x1c3a]` | 0000:1bf1 | [BackgroundWorld.paintBackgroundOverlayColumns](../src/game/world/background.ts) |
| `0000:1b19` | [BackgroundWorld.paintBackgroundOverlayColumns](../src/game/world/background.ts) | `jmp word ptr [si + 0x1c3a]` | 0000:1bb1 | [BackgroundWorld.paintBackgroundOverlayColumns](../src/game/world/background.ts) |
| `0000:1b19` | [BackgroundWorld.paintBackgroundOverlayColumns](../src/game/world/background.ts) | `jmp word ptr [si + 0x1c3a]` | 0000:1b71 | [BackgroundWorld.paintBackgroundOverlayColumns](../src/game/world/background.ts) |
| `0000:1b19` | [BackgroundWorld.paintBackgroundOverlayColumns](../src/game/world/background.ts) | `jmp word ptr [si + 0x1c3a]` | 0000:1b31 | [BackgroundWorld.paintBackgroundOverlayColumns](../src/game/world/background.ts) |
| `0000:1b19` | [BackgroundWorld.paintBackgroundOverlayColumns](../src/game/world/background.ts) | `jmp word ptr [si + 0x1c3a]` | 0000:1be7 | [BackgroundWorld.paintBackgroundOverlayColumns](../src/game/world/background.ts) |
| `0000:1b19` | [BackgroundWorld.paintBackgroundOverlayColumns](../src/game/world/background.ts) | `jmp word ptr [si + 0x1c3a]` | 0000:1ba7 | [BackgroundWorld.paintBackgroundOverlayColumns](../src/game/world/background.ts) |
| `0000:1b19` | [BackgroundWorld.paintBackgroundOverlayColumns](../src/game/world/background.ts) | `jmp word ptr [si + 0x1c3a]` | 0000:1b67 | [BackgroundWorld.paintBackgroundOverlayColumns](../src/game/world/background.ts) |
| `0000:1b19` | [BackgroundWorld.paintBackgroundOverlayColumns](../src/game/world/background.ts) | `jmp word ptr [si + 0x1c3a]` | 0000:1b27 | [BackgroundWorld.paintBackgroundOverlayColumns](../src/game/world/background.ts) |
| `0000:339b` | [EntityFrames.updateEntitySpriteFrames](../src/game/entities/frames.ts) | `call word ptr [0x33bb]` | 0000:3294 | [copyEntityFrameTilesMirrored](../docs/typescript-architecture.md) |
| `0000:339b` | [EntityFrames.updateEntitySpriteFrames](../src/game/entities/frames.ts) | `call word ptr [0x33bb]` | 0000:3213 | [copyEntityFrameTilesForward](../docs/typescript-architecture.md) |
| `0000:45ad` | [Actor.advance](../src/game/actors/actor.ts) | `jmp word ptr [si + 0x45b1]` | 0000:4c9e | [Actor.advance](../src/game/actors/actor.ts) |
| `0000:45ad` | [Actor.advance](../src/game/actors/actor.ts) | `jmp word ptr [si + 0x45b1]` | 0000:471e | [Actor.advance](../src/game/actors/actor.ts) |
| `0000:45ad` | [Actor.advance](../src/game/actors/actor.ts) | `jmp word ptr [si + 0x45b1]` | 0000:49df | [Actor.advance](../src/game/actors/actor.ts) |
| `0000:45ad` | [Actor.advance](../src/game/actors/actor.ts) | `jmp word ptr [si + 0x45b1]` | 0000:479f | [Actor.advance](../src/game/actors/actor.ts) |
| `0000:45ad` | [Actor.advance](../src/game/actors/actor.ts) | `jmp word ptr [si + 0x45b1]` | 0000:4d1d | [Actor.advance](../src/game/actors/actor.ts) |
| `0000:45ad` | [Actor.advance](../src/game/actors/actor.ts) | `jmp word ptr [si + 0x45b1]` | 0000:4edb | [Actor.advance](../src/game/actors/actor.ts) |
| `0000:45ad` | [Actor.advance](../src/game/actors/actor.ts) | `jmp word ptr [si + 0x45b1]` | 0000:4cd8 | [Actor.advance](../src/game/actors/actor.ts) |
| `0000:45ad` | [Actor.advance](../src/game/actors/actor.ts) | `jmp word ptr [si + 0x45b1]` | 0000:4ad7 | [Actor.advance](../src/game/actors/actor.ts) |
| `0000:45ad` | [Actor.advance](../src/game/actors/actor.ts) | `jmp word ptr [si + 0x45b1]` | 0000:4d90 | [Actor.advance](../src/game/actors/actor.ts) |
| `0000:45ad` | [Actor.advance](../src/game/actors/actor.ts) | `jmp word ptr [si + 0x45b1]` | 0000:4990 | [Actor.advance](../src/game/actors/actor.ts) |
| `0000:45ad` | [Actor.advance](../src/game/actors/actor.ts) | `jmp word ptr [si + 0x45b1]` | 0000:4710 | [Actor.advance](../src/game/actors/actor.ts) |
| `0000:45ad` | [Actor.advance](../src/game/actors/actor.ts) | `jmp word ptr [si + 0x45b1]` | 0000:4b11 | [Actor.advance](../src/game/actors/actor.ts) |
| `0000:45ad` | [Actor.advance](../src/game/actors/actor.ts) | `jmp word ptr [si + 0x45b1]` | 0000:484f | [Actor.advance](../src/game/actors/actor.ts) |
| `0000:45ad` | [Actor.advance](../src/game/actors/actor.ts) | `jmp word ptr [si + 0x45b1]` | 0000:490a | [Actor.advance](../src/game/actors/actor.ts) |
| `0000:45ad` | [Actor.advance](../src/game/actors/actor.ts) | `jmp word ptr [si + 0x45b1]` | 0000:4e8b | [Actor.advance](../src/game/actors/actor.ts) |
| `0000:45ad` | [Actor.advance](../src/game/actors/actor.ts) | `jmp word ptr [si + 0x45b1]` | 0000:4a08 | [Actor.advance](../src/game/actors/actor.ts) |
| `0000:45ad` | [Actor.advance](../src/game/actors/actor.ts) | `jmp word ptr [si + 0x45b1]` | 0000:4dc6 | [Actor.advance](../src/game/actors/actor.ts) |
| `0000:45ad` | [Actor.advance](../src/game/actors/actor.ts) | `jmp word ptr [si + 0x45b1]` | 0000:47c4 | [Actor.advance](../src/game/actors/actor.ts) |
| `0000:45ad` | [Actor.advance](../src/game/actors/actor.ts) | `jmp word ptr [si + 0x45b1]` | 0000:483c | [Actor.advance](../src/game/actors/actor.ts) |
| `0000:45ad` | [Actor.advance](../src/game/actors/actor.ts) | `jmp word ptr [si + 0x45b1]` | 0000:47fc | [Actor.advance](../src/game/actors/actor.ts) |
| `0000:45ad` | [Actor.advance](../src/game/actors/actor.ts) | `jmp word ptr [si + 0x45b1]` | 0000:4d7d | [Actor.advance](../src/game/actors/actor.ts) |
| `0000:45ad` | [Actor.advance](../src/game/actors/actor.ts) | `jmp word ptr [si + 0x45b1]` | 0000:4eb9 | [Actor.advance](../src/game/actors/actor.ts) |
| `0000:45ad` | [Actor.advance](../src/game/actors/actor.ts) | `jmp word ptr [si + 0x45b1]` | 0000:4cb6 | [Actor.advance](../src/game/actors/actor.ts) |
| `0000:45ad` | [Actor.advance](../src/game/actors/actor.ts) | `jmp word ptr [si + 0x45b1]` | 0000:4ef7 | [GameActor.sound](../src/game/actors/game-actor.ts) |
| `0000:45ad` | [Actor.advance](../src/game/actors/actor.ts) | `jmp word ptr [si + 0x45b1]` | 0000:4831 | [Actor.advance](../src/game/actors/actor.ts) |
| `0000:45ad` | [Actor.advance](../src/game/actors/actor.ts) | `jmp word ptr [si + 0x45b1]` | 0000:4cab | [Actor.advance](../src/game/actors/actor.ts) |
| `0000:45ad` | [Actor.advance](../src/game/actors/actor.ts) | `jmp word ptr [si + 0x45b1]` | 0000:49e8 | [Actor.advance](../src/game/actors/actor.ts) |
| `0000:45ad` | [Actor.advance](../src/game/actors/actor.ts) | `jmp word ptr [si + 0x45b1]` | 0000:47a9 | [Actor.advance](../src/game/actors/actor.ts) |
| `0000:45ad` | [Actor.advance](../src/game/actors/actor.ts) | `jmp word ptr [si + 0x45b1]` | 0000:4c67 | [Actor.advance](../src/game/actors/actor.ts) |
| `0000:45ad` | [Actor.advance](../src/game/actors/actor.ts) | `jmp word ptr [si + 0x45b1]` | 0000:4ea0 | [Actor.advance](../src/game/actors/actor.ts) |
| `0000:45ad` | [Actor.advance](../src/game/actors/actor.ts) | `jmp word ptr [si + 0x45b1]` | 0000:4de1 | [Actor.advance](../src/game/actors/actor.ts) |
| `0000:4c8b` | [GameActor.react](../src/game/actors/game-actor.ts) | `call word ptr [0x4c9b]` | 0000:541d | [GameActor.compareLinkedEntityCommand](../src/game/actors/game-actor.ts) |
| `0000:4c8b` | [GameActor.react](../src/game/actors/game-actor.ts) | `call word ptr [0x4c9b]` | 0000:561d | [PlayerActor.compareJumpMomentumWithMaximum](../src/game/actors/player.ts) |
| `0000:4c8b` | [GameActor.react](../src/game/actors/game-actor.ts) | `call word ptr [0x4c9b]` | 0000:589a | [CombatantActor.markSceneBoundaryResponse](../src/game/actors/combatant.ts) |
| `0000:4c8b` | [GameActor.react](../src/game/actors/game-actor.ts) | `call word ptr [0x4c9b]` | 0000:5f9a | [GameActor.saveFixedAction](../src/game/actors/game-actor.ts) |
| `0000:4c8b` | [GameActor.react](../src/game/actors/game-actor.ts) | `call word ptr [0x4c9b]` | 0000:5c9b | [compareEntityCallbackLatchWithOne](../docs/actors.md) |
| `0000:4c8b` | [GameActor.react](../src/game/actors/game-actor.ts) | `call word ptr [0x4c9b]` | 0000:5a98 | [GameActor.selectEntityAssetActionWithRendererFlag](../src/game/actors/game-actor.ts) |
| `0000:4c8b` | [GameActor.react](../src/game/actors/game-actor.ts) | `call word ptr [0x4c9b]` | 0000:5199 | [BulldogActor.triggerEntityTimeoutAction](../src/game/actors/bulldog.ts) |
| `0000:4c8b` | [GameActor.react](../src/game/actors/game-actor.ts) | `call word ptr [0x4c9b]` | 0000:5497 | [CombatantActor.restoreMusicAfterSequenceTwenty](../src/game/actors/combatant.ts) |
| `0000:4c8b` | [GameActor.react](../src/game/actors/game-actor.ts) | `call word ptr [0x4c9b]` | 0000:5617 | [PlayerActor.compareJumpMomentumWithLongJumpThreshold](../src/game/actors/player.ts) |
| `0000:4c8b` | [GameActor.react](../src/game/actors/game-actor.ts) | `call word ptr [0x4c9b]` | 0000:5894 | [CombatantActor.clearSceneBoundaryResponse](../src/game/actors/combatant.ts) |
| `0000:4c8b` | [GameActor.react](../src/game/actors/game-actor.ts) | `call word ptr [0x4c9b]` | 0000:5a91 | [EffectActor.compareEntityHeightWithTwenty](../src/game/actors/effect.ts) |
| `0000:4c8b` | [GameActor.react](../src/game/actors/game-actor.ts) | `call word ptr [0x4c9b]` | 0000:5b8b | [GameActor.saveCurrentAction](../src/game/actors/game-actor.ts) |
| `0000:4c8b` | [GameActor.react](../src/game/actors/game-actor.ts) | `call word ptr [0x4c9b]` | 0000:5f8b | [GameActor.snapshotFacingAndSuppressBoundaryMode](../src/game/actors/game-actor.ts) |
| `0000:4c8b` | [GameActor.react](../src/game/actors/game-actor.ts) | `call word ptr [0x4c9b]` | 0000:5609 | [GameActor.increaseJumpMomentum](../src/game/actors/game-actor.ts) |
| `0000:4c8b` | [GameActor.react](../src/game/actors/game-actor.ts) | `call word ptr [0x4c9b]` | 0000:5706 | [PlayerActor.compareFacingAdjustedPlayerCommand](../src/game/actors/player.ts) |
| `0000:4c8b` | [GameActor.react](../src/game/actors/game-actor.ts) | `call word ptr [0x4c9b]` | 0000:5787 | [GameActor.linkedRecoveryReady](../src/game/actors/game-actor.ts) |
| `0000:4c8b` | [GameActor.react](../src/game/actors/game-actor.ts) | `call word ptr [0x4c9b]` | 0000:5a03 | [GorillaActor.comparePlayerHorizontalDistanceWithThirtyThree](../src/game/actors/gorilla.ts) |
| `0000:4c8b` | [GameActor.react](../src/game/actors/game-actor.ts) | `call word ptr [0x4c9b]` | 0000:6000 | [PlayerActor.testEntityStaminaAtLeastOne](../src/game/actors/player.ts) |
| `0000:4c8b` | [GameActor.react](../src/game/actors/game-actor.ts) | `call word ptr [0x4c9b]` | 0000:593e | [GorillaActor.disableLinkedCommandBypass](../src/game/actors/gorilla.ts) |
| `0000:4c8b` | [GameActor.react](../src/game/actors/game-actor.ts) | `call word ptr [0x4c9b]` | 0000:55bd | [PlayerActor.increaseEntityHeightByThirtyTwo](../src/game/actors/player.ts) |
| `0000:4c8b` | [GameActor.react](../src/game/actors/game-actor.ts) | `call word ptr [0x4c9b]` | 0000:5e3d | [KarateGuyActor.linkedActorAllowsFollowup](../src/game/actors/karate-guy.ts) |
| `0000:4c8b` | [GameActor.react](../src/game/actors/game-actor.ts) | `call word ptr [0x4c9b]` | 0000:5c3a | [ScalperBaseActor.compareLinkSlotWithOneThenClearIt](../src/game/actors/scalper-base.ts) |
| `0000:4c8b` | [GameActor.react](../src/game/actors/game-actor.ts) | `call word ptr [0x4c9b]` | 0000:5fba | [EffectActor.restartRecoveryCountdown](../src/game/actors/effect.ts) |
| `0000:4c8b` | [GameActor.react](../src/game/actors/game-actor.ts) | `call word ptr [0x4c9b]` | 0000:54bb | [PlayerActor.selectInteractionDamage](../src/game/actors/player.ts) |
| `0000:4c8b` | [GameActor.react](../src/game/actors/game-actor.ts) | `call word ptr [0x4c9b]` | 0000:5938 | [GorillaActor.enableLinkedCommandBypass](../src/game/actors/gorilla.ts) |
| `0000:4c8b` | [GameActor.react](../src/game/actors/game-actor.ts) | `call word ptr [0x4c9b]` | 0000:5239 | [PlayerActor.comparePlayerTargetWithBulldog](../src/game/actors/player.ts) |
| `0000:4c8b` | [GameActor.react](../src/game/actors/game-actor.ts) | `call word ptr [0x4c9b]` | 0000:5eb5 | [CombatantActor.comparePlayerHorizontalDistanceWithStageMargin](../src/game/actors/combatant.ts) |
| `0000:4c8b` | [GameActor.react](../src/game/actors/game-actor.ts) | `call word ptr [0x4c9b]` | 0000:52b3 | [CombatantActor.currentRoleIsFatty](../src/game/actors/combatant.ts) |
| `0000:4c8b` | [GameActor.react](../src/game/actors/game-actor.ts) | `call word ptr [0x4c9b]` | 0000:502f | [GameActor.setPlayerSideFromEntityProjectedX](../src/game/actors/game-actor.ts) |
| `0000:4c8b` | [GameActor.react](../src/game/actors/game-actor.ts) | `call word ptr [0x4c9b]` | 0000:5d2d | [GrannyActor.spendBonusProgress](../src/game/actors/granny.ts) |
| `0000:4c8b` | [GameActor.react](../src/game/actors/game-actor.ts) | `call word ptr [0x4c9b]` | 0000:5e2d | [KarateGuyActor.linkedActorAllowsFollowup](../src/game/actors/karate-guy.ts) |
| `0000:4c8b` | [GameActor.react](../src/game/actors/game-actor.ts) | `call word ptr [0x4c9b]` | 0000:59a9 | [GorillaActor.setRendererResponseToFive](../src/game/actors/gorilla.ts) |
| `0000:4c8b` | [GameActor.react](../src/game/actors/game-actor.ts) | `call word ptr [0x4c9b]` | 0000:5fa6 | [EffectActor.beginRecovery](../src/game/actors/effect.ts) |
| `0000:4c8b` | [GameActor.react](../src/game/actors/game-actor.ts) | `call word ptr [0x4c9b]` | 0000:58a7 | [CombatantActor.useReactiveBoundaryMode](../src/game/actors/combatant.ts) |
| `0000:4c8b` | [GameActor.react](../src/game/actors/game-actor.ts) | `call word ptr [0x4c9b]` | 0000:58a0 | [CombatantActor.useNormalBoundaryMode](../src/game/actors/combatant.ts) |
| `0000:4c8b` | [GameActor.react](../src/game/actors/game-actor.ts) | `call word ptr [0x4c9b]` | 0000:52a1 | [PlayerActor.targetRoleIsFatty](../src/game/actors/player.ts) |
| `0000:4c8b` | [GameActor.react](../src/game/actors/game-actor.ts) | `call word ptr [0x4c9b]` | 0000:50dc | [ThrownObjectActor.compareEntityHeightWithSeventy](../src/game/actors/thrown-object.ts) |
| `0000:4c8b` | [GameActor.react](../src/game/actors/game-actor.ts) | `call word ptr [0x4c9b]` | 0000:50d6 | [ThrownObjectActor.setRendererControlToNegativeTwo](../src/game/actors/thrown-object.ts) |
| `0000:4c8b` | [GameActor.react](../src/game/actors/game-actor.ts) | `call word ptr [0x4c9b]` | 0000:5a52 | [GameActor.copyLinkedMovementFacing](../src/game/actors/game-actor.ts) |
| `0000:4c8b` | [GameActor.react](../src/game/actors/game-actor.ts) | `call word ptr [0x4c9b]` | 0000:5cca | [GrannyActor.selectRewardChance](../src/game/actors/granny.ts) |
| `0000:4c8b` | [GameActor.react](../src/game/actors/game-actor.ts) | `call word ptr [0x4c9b]` | 0000:50cb | [ThrownObjectActor.restorePlayerStaminaToTen](../src/game/actors/thrown-object.ts) |
| `0000:4c8b` | [GameActor.react](../src/game/actors/game-actor.ts) | `call word ptr [0x4c9b]` | 0000:584b | [GameActor.linkedRecoveryIdle](../src/game/actors/game-actor.ts) |
| `0000:4c8b` | [GameActor.react](../src/game/actors/game-actor.ts) | `call word ptr [0x4c9b]` | 0000:55c9 | [PlayerActor.decreaseEntityHeightByThirtyTwo](../src/game/actors/player.ts) |
| `0000:4c8b` | [GameActor.react](../src/game/actors/game-actor.ts) | `call word ptr [0x4c9b]` | 0000:5c47 | [ScalperBaseActor.advanceLinkForNearPlayerOutsideCenterBand](../src/game/actors/scalper-base.ts) |
| `0000:4c8b` | [GameActor.react](../src/game/actors/game-actor.ts) | `call word ptr [0x4c9b]` | 0000:5945 | [GorillaAttackActor.compareLinkedCommandUnlessBypassed](../src/game/actors/gorilla-attack.ts) |
| `0000:4c8b` | [GameActor.react](../src/game/actors/game-actor.ts) | `call word ptr [0x4c9b]` | 0000:6245 | [GameActor.clearBoundaryModeAndCheckExitBand](../src/game/actors/game-actor.ts) |
| `0000:4c8b` | [GameActor.react](../src/game/actors/game-actor.ts) | `call word ptr [0x4c9b]` | 0000:5fc0 | [EffectActor.advanceRecovery](../src/game/actors/effect.ts) |
| `0000:4c8b` | [GameActor.react](../src/game/actors/game-actor.ts) | `call word ptr [0x4c9b]` | 0000:587e | [GameActor.selectEntityAssetActionAndComparePlayerFacing](../src/game/actors/game-actor.ts) |
| `0000:4c8b` | [GameActor.react](../src/game/actors/game-actor.ts) | `call word ptr [0x4c9b]` | 0000:507c | [ThrownObjectActor.copyPlayerMotionDirection](../src/game/actors/thrown-object.ts) |
| `0000:4c8b` | [GameActor.react](../src/game/actors/game-actor.ts) | `call word ptr [0x4c9b]` | 0000:5c7a | [ScalperBaseActor.clearLinkAndConditionallyPlaceEntityOnRight](../src/game/actors/scalper-base.ts) |
| `0000:4c8b` | [GameActor.react](../src/game/actors/game-actor.ts) | `call word ptr [0x4c9b]` | 0000:60fa | [GameActor.comparePlayerHorizontalDistanceWithStageThreshold](../src/game/actors/game-actor.ts) |
| `0000:4c8b` | [GameActor.react](../src/game/actors/game-actor.ts) | `call word ptr [0x4c9b]` | 0000:5cf6 | [GrannyActor.recordBonusProgress](../src/game/actors/granny.ts) |
| `0000:4c8b` | [GameActor.react](../src/game/actors/game-actor.ts) | `call word ptr [0x4c9b]` | 0000:5a74 | [EffectActor.applyRandomHeightOffsetAndResetMotionPhase](../src/game/actors/effect.ts) |
| `0000:4c8b` | [GameActor.react](../src/game/actors/game-actor.ts) | `call word ptr [0x4c9b]` | 0000:5f73 | [GameActor.saveWhenFacingChanges](../src/game/actors/game-actor.ts) |
| `0000:4c8b` | [GameActor.react](../src/game/actors/game-actor.ts) | `call word ptr [0x4c9b]` | 0000:5870 | [GameActor.restoreEntityInterruptedAssetVariant](../src/game/actors/game-actor.ts) |
| `0000:4c8b` | [GameActor.react](../src/game/actors/game-actor.ts) | `call word ptr [0x4c9b]` | 0000:5c71 | [ScalperBaseActor.hasTimeoutEvent](../src/game/actors/scalper-base.ts) |
| `0000:4c8b` | [GameActor.react](../src/game/actors/game-actor.ts) | `call word ptr [0x4c9b]` | 0000:59ec | [GorillaActor.comparePlayerHorizontalDistanceWithFortyFive](../src/game/actors/gorilla.ts) |
| `0000:4c8b` | [GameActor.react](../src/game/actors/game-actor.ts) | `call word ptr [0x4c9b]` | 0000:626d | [CombatantActor.compareEntityXWithWrapDependentLimit](../src/game/actors/combatant.ts) |
| `0000:4c8b` | [GameActor.react](../src/game/actors/game-actor.ts) | `call word ptr [0x4c9b]` | 0000:50ea | [SpeechBubbleActor.placeEntityTwentyFourXUnitsAfterPlayer](../src/game/actors/speech-bubble.ts) |
| `0000:4c8b` | [GameActor.react](../src/game/actors/game-actor.ts) | `call word ptr [0x4c9b]` | 0000:5867 | [CombatantActor.saveEntityInterruptedAssetVariant](../src/game/actors/combatant.ts) |
| `0000:4c8b` | [GameActor.react](../src/game/actors/game-actor.ts) | `call word ptr [0x4c9b]` | 0000:5a67 | [GameActor.chooseRandomHeightPhase](../src/game/actors/game-actor.ts) |
| `0000:4c8b` | [GameActor.react](../src/game/actors/game-actor.ts) | `call word ptr [0x4c9b]` | 0000:50e3 | [SpeechBubbleActor.setEntityHeightToOneHundredFortyThree](../src/game/actors/speech-bubble.ts) |
| `0000:4c8b` | [GameActor.react](../src/game/actors/game-actor.ts) | `call word ptr [0x4c9b]` | 0000:5360 | [CombatantActor.entityStaminaIsNonpositive](../src/game/actors/combatant.ts) |
| `0000:66c0` | [GameAudio.advanceSoundSequencer](../src/game/audio/tracks.ts) | `jmp word ptr [0x6298]` | 0000:695e | [GameAudio.advanceSoundTrackCommands](../src/game/audio/tracks.ts) |
| `0000:66c0` | [GameAudio.advanceSoundSequencer](../src/game/audio/tracks.ts) | `jmp word ptr [0x6298]` | 0000:696f | [GameAudio.advanceSoundTrackCommands](../src/game/audio/tracks.ts) |
| `0000:66c0` | [GameAudio.advanceSoundSequencer](../src/game/audio/tracks.ts) | `jmp word ptr [0x6298]` | 0000:694d | [GameAudio.advanceSoundSequencer](../src/game/audio/tracks.ts) |
| `0000:66c0` | [GameAudio.advanceSoundSequencer](../src/game/audio/tracks.ts) | `jmp word ptr [0x6298]` | 0000:6769 | [GameAudio.advanceSoundSequencer](../src/game/audio/tracks.ts) |
| `0000:824b` | [Actor.advance](../src/game/actors/actor.ts) | `jmp si` | 0000:0252 | [BackgroundBands.rebuildBackgroundBandConfiguration](../src/game/rendering/scene/bands.ts) |
| `0000:824b` | [Actor.advance](../src/game/actors/actor.ts) | `jmp si` | 0000:0523 | [Actor.advance](../src/game/actors/actor.ts) |
| `0000:8a94` | [SceneRenderer.renderAndFlushEnabledRectangle](../src/game/rendering/scene/renderer.ts) | `call word ptr [0x909d]` | 0000:9aaf | [CgaRenderer.copyCgaRectangleToVideo](../src/game/rendering/raster/cga.ts) |
| `0000:8a94` | [SceneRenderer.renderAndFlushEnabledRectangle](../src/game/rendering/scene/renderer.ts) | `call word ptr [0x909d]` | 0000:a8aa | [copyTandyRectangleToVideo](../docs/platform-profiles.md) |
| `0000:8a94` | [SceneRenderer.renderAndFlushEnabledRectangle](../src/game/rendering/scene/renderer.ts) | `call word ptr [0x909d]` | 0000:a486 | [EgaRenderer.copyEgaRectangleToVideo](../src/game/rendering/raster/ega.ts) |
| `0000:8bed` | [SceneRenderer.prepareAndRenderTileRectangle](../src/game/rendering/scene/renderer.ts) | `call word ptr [0x909b]` | 0000:a5f2 | [renderTandyRectangleIntoWorkBuffer](../docs/platform-profiles.md) |
| `0000:8bed` | [SceneRenderer.prepareAndRenderTileRectangle](../src/game/rendering/scene/renderer.ts) | `call word ptr [0x909b]` | 0000:9782 | [CgaRenderer.renderCgaRectangleIntoWorkBuffer](../src/game/rendering/raster/cga.ts) |
| `0000:8bed` | [SceneRenderer.prepareAndRenderTileRectangle](../src/game/rendering/scene/renderer.ts) | `call word ptr [0x909b]` | 0000:a201 | [EgaRenderer.renderEgaRectangleIntoWorkBuffer](../src/game/rendering/raster/ega.ts) |
| `0000:8c06` | [SceneRenderer.flushCurrentRectangle](../src/game/rendering/scene/renderer.ts) | `call word ptr [0x909d]` | 0000:9aaf | [CgaRenderer.copyCgaRectangleToVideo](../src/game/rendering/raster/cga.ts) |
| `0000:8c06` | [SceneRenderer.flushCurrentRectangle](../src/game/rendering/scene/renderer.ts) | `call word ptr [0x909d]` | 0000:a8aa | [copyTandyRectangleToVideo](../docs/platform-profiles.md) |
| `0000:8c06` | [SceneRenderer.flushCurrentRectangle](../src/game/rendering/scene/renderer.ts) | `call word ptr [0x909d]` | 0000:a486 | [EgaRenderer.copyEgaRectangleToVideo](../src/game/rendering/raster/ega.ts) |
| `0000:8dd1` | [BadstrGame.serviceSoundTimer](../src/game/controller.ts) | `ljmp cs:[0x8d68]` | unresolved | unowned |
| `0000:8fab` | [GameKeyboard.keyboardInterruptHandler](../src/game/input/keyboard.ts) | `ljmp cs:[0x88d1]` | unresolved | unowned |
| `0000:939b` | [SpriteRenderer.paintSprite](../src/game/rendering/sprites/renderer.ts) | `call word ptr [0x921b]` | 0000:94c7 | [drawCgaSpans](../src/game/rendering/raster/cga-spans.ts) |
| `0000:939b` | [SpriteRenderer.paintSprite](../src/game/rendering/sprites/renderer.ts) | `call word ptr [0x921b]` | 0000:9643 | [drawTandyStackSpans](../docs/platform-profiles.md) |
| `0000:939b` | [SpriteRenderer.paintSprite](../src/game/rendering/sprites/renderer.ts) | `call word ptr [0x921b]` | 0000:9583 | [EgaRenderer.drawEgaSpans](../src/game/rendering/raster/ega.ts) |
| `0000:941d` | [SpriteRenderer.paintSprite](../src/game/rendering/sprites/renderer.ts) | `call word ptr [0x921b]` | 0000:94c7 | [drawCgaSpans](../src/game/rendering/raster/cga-spans.ts) |
| `0000:941d` | [SpriteRenderer.paintSprite](../src/game/rendering/sprites/renderer.ts) | `call word ptr [0x921b]` | 0000:9643 | [drawTandyStackSpans](../docs/platform-profiles.md) |
| `0000:941d` | [SpriteRenderer.paintSprite](../src/game/rendering/sprites/renderer.ts) | `call word ptr [0x921b]` | 0000:9583 | [EgaRenderer.drawEgaSpans](../src/game/rendering/raster/ega.ts) |
| `0000:949a` | [SpriteRenderer.paintSprite](../src/game/rendering/sprites/renderer.ts) | `call word ptr [0x921b]` | 0000:94c7 | [drawCgaSpans](../src/game/rendering/raster/cga-spans.ts) |
| `0000:949a` | [SpriteRenderer.paintSprite](../src/game/rendering/sprites/renderer.ts) | `call word ptr [0x921b]` | 0000:9643 | [drawTandyStackSpans](../docs/platform-profiles.md) |
| `0000:949a` | [SpriteRenderer.paintSprite](../src/game/rendering/sprites/renderer.ts) | `call word ptr [0x921b]` | 0000:9583 | [EgaRenderer.drawEgaSpans](../src/game/rendering/raster/ega.ts) |
| `0000:94c3` | [drawCgaSpans](../src/game/rendering/raster/cga-spans.ts) | `jmp word ptr [0x9217]` | unresolved | unowned |
| `0000:95a4` | [EgaRenderer.drawEgaSpans](../src/game/rendering/raster/ega.ts) | `jmp word ptr [0x9217]` | unresolved | unowned |
| `0000:9668` | [drawTandyStackSpans](../docs/platform-profiles.md) | `jmp word ptr [0x9217]` | unresolved | unowned |
