# Actor routines removed because nothing selects them

Paths in an entry are those of the commit the entry names, not of today's tree: a file may have moved or gone since.

Provenance for deletions from `src/game/actors/`. Each entry names the commit, the routines, and the
trace that shows no writer selects them. Restore from the named earlier commit if that trace is ever
shown wrong.

## bf6c726: five combatant routines

Removed: `steppedHitReaction`, `threeFrameWalk`, `finishThreeFrameWalk`, `refreshNearPlayer`,
`oneFramePause`.

Selection sources: their move tables were `COMBAT_MOVES.{steppedHitReaction, threeFrameWalk,
finishThreeFrameWalk}` and `MOVEMENT_MOVES.oneFramePause`; `refreshNearPlayer` had no table (it only
refreshed). The tables are removed with them.

Writers traced, not observed:

1. **TypeScript writers.** At 81df127 each name occurs once as a definition in `combatant.ts` and once
   as a table key (`git grep` over `src`, `tests`, `tools`). No `this.<name>`, `.bind(this.<name>)`,
   `react(create: ...)` or `select(...)` mentions them. There is no string-keyed dispatch in
   `src/game/actors` (`git grep` for `this[...]` finds none) and nothing enumerates the move tables by
   key. A subclass can only select an inherited method by naming it, and none does.
2. **Original writers.** An action routine starts only through an action-script callback word. Tag
   `dos-verification-v1`, `analysis/script-callbacks.json`, lists all 63 callback targets with their
   literal sites. `analysis/typescript-call-graph.json` maps targets to methods through
   `original_entries`: 62 of the 63 targets are covered by other methods, and the 63rd, `0000:5c9b`, is
   the pure comparison `compareEntityCallbackLatchWithOne` (`docs/functions.md` line 193), not a
   routine. The five routines carry `original_entries = []`. No original callback word selects any of
   them. The research called them recovered interior entries (fall-through points inside other
   routines), whose bodies the sibling routines already play inline.

Limit: step 2 relies on the research mapping being complete for callback words (63 static literal
sites). A routine reached through a computed callback would not show there; no computed writer exists
in the TypeScript (step 1), which is where the browser build selects actions.

Restore with `git show 81df127:src/game/actors/combatant.ts`.

## Scene band, region and street-cache machinery (render composition)

Removed from `src/game/rendering/scene` in the commit that adds this entry: `BackgroundBands`
(`bands.ts`: `rebuildBackgroundBandConfiguration`, `restoreRendererBoundsAndContinuation`,
`selectFirst/Second/ThirdBackgroundBand`, `selectFirst/SecondBackgroundTransition`, `setBandTiles`,
`setTransitionTiles`, `setOverlayHeight`, `resetSceneContinuation`), and in `SceneRenderer`:
`alignRendererRegionsAndCollectDirtyBits`, `collectDirtyRendererRegionBounds`,
`initializeAndCollectRegionBounds`, `renderUnionOfRegionBounds` with their storage (`regions`,
`rendererActiveRegions`, `rendererDirtyRegions`, `wideRegions`, `bandBottom`, the band heights and
ends, `configurationCountdown`) and `RENDER_REGION_MASKS`. Restore from the parent of that commit.
Fixture keys of this storage were dropped from `tests/fixtures/renderer-initial-state.json` by
filtering the committed JSON; every surviving value is unchanged.

Traced, not observed:

1. **Pixel consumers.** The only outputs of the band steps that reach pixels were (a) the loop bound
   `bandBottom`, (b) the eight edge-mask plane cells 1016 to 1023 and (c) the first region's row.
   (a) In the logged tapes (opening-1, clear-5 and death-9-deep, CGA) the band loop of every update ran exactly two passes, rows 0-32 and 32-200 (`copyBottom` logged per update): the first pass ends at the
   rebuild's 81, the remaining steps always ran to 255. A step could end the update early only when
   `baseHeight` is 42 or 84; `baseHeight` is the height of the owner of artwork cell 1, which is the
   player's budget (`artwork-rules.ts`), and ranged 192 to 236 over all 42 tapes in CGA (29,992 updates; no update stopped its sequence early). So every
   update runs its band sequence to the end and the frame has two bands. (b) `updateScene` writes the
   same eight cells (cells 0-3 and 10-13 of the owner tiles) at the point the HUD is painted. The
   later band steps rewrote them with other cells after the last HUD paint of the update, so only
   plane hashes after a frame saw them; no test or pixel does. (c) The prop's anchor row is now
   `SceneRenderer.propAnchorY`, the region-0 alignment applied to `firstBandY`.
2. **Other consumers.** `git grep` over `src`, `tests`, `tools` for each removed name finds none
   outside the removed code and the renderer-state fixture; `derivedX`, `derivedMasks`, `bandX`,
   `baseHeight`, `firstBandX/Y` stay because `RenderGeometry` still derives them and
   `tests/fixtures/geometry.json` pins them.
3. **Original callbacks.** None of these is an action-script callback target (`analysis/script-callbacks.json`
   lists actor callbacks); the scene routines are called only from the frame loop, which now calls
   `updateScene`.
4. **Frames.** Present-for-present SHA-1 comparison of all 84 recordings against the previous head: no
   difference.

The street is no longer cached either: `paintStreetLine` lays the panorama window at the camera offset
over the background cache, which keeps the HUD rows and the pre-street stage card.

## Render geometry outputs and the scene phase byte (follow-up to the band removal)

Removed after the band machinery: `RenderGeometry` outputs `derivedX[16]`, `derivedMasks[4]`,
`bandX`, `baseHeight`, `ownerCells[].savedOffset` and the second lead cell's mask derivation (2BA8
second half); `SceneRenderer.rendererPhaseAndFlags` and `savedPhase`;
`RenderGeometry.prepareSceneRendererFlagsAndDerivedPositions` and
`restoreSceneRendererConfiguration` (now `SceneFrames.updateScene` and `useStagePalette`);
`session/players.ts` no longer sets `baseHeight`. Restore from the parent of the commit that adds
this entry.

Traced, not observed:

1. `derivedX`, `bandX`, `baseHeight` and `savedOffset` had no reader once the band steps went
   (`git grep` in `src`, `tests`, `tools`: writers only). `derivedMasks` had one: bit 0 of
   `derivedMasks[0]`, read for the prop's anchor row and its previous x. Every branch that wrote
   `derivedMasks[0]` ORs in `borderFallback`, whose bit 0 is "the first cell's owner is unlocked and
   lies at x of 256 or more"; the large-sprite loop sets only bits 4 to 7. That bit is now
   `SceneRenderer.firstBandPastPage`.
2. `rendererPhaseAndFlags` was set to 16 at session start. The scene rewrote it as
   `(flags & 0xF8) | phase` with phase at most 7 (the camera phase, or the hit phase of at most
   3 + the 0 to 7 sub-column phase), and the response phase ORed in is at most 3, so bit 16 is never
   changed and the low three bits are never read. The only reader tested bit 16 (tile colours with
   bit 8 draw in two colours); that is `SPECIAL_TILE_COLOR_BIT`. The sub-column phase and hit phase
   (`rendererResponsePhase`, `rendererCombinedPhase`, written by `StreetBackground.advanceCamera`)
   now reach no pixel; they stay because `tests/street-camera.test.mjs` pins them, and the four
   hit-offset draws per scenery command must keep consuming the shared random stream.
3. Pins: `tests/fixtures/geometry.json` was re-recorded from the code before this change with the
   reduced state (owner cells without `savedOffset`, `firstBandPastPage` for `derivedMasks[0] & 1`;
   extents and call counts unchanged) and the new code reproduces it. `renderer-initial-state.json`
   and `ui-residue.json` lost only the keys and value of the removed storage; `firstBandPastPage`
   (false) is the one added key.
4. Frames: present-for-present SHA-1 comparison of all 84 recordings against the head before the
   change: no difference.

## Hit-shake phase offsets (world/)

Removed: `SceneRenderer.rendererResponsePhase` and `rendererCombinedPhase`,
`Camera.hitOffsets`, `hitOffsetPixels` and `phaseDuringHit`, and `StageUpdate.yielded`
(always true, no reader). Restore from the parent of the commit that adds this entry.

Traced: the two phase fields' only reader was the scene phase byte, removed above (low three bits,
never read); no TypeScript writer or original callback selects the offset elsewhere. The shake
itself is a row displacement (`SHAKE_ROWS`), not a column phase. The four draws of 100 per visited
scenery command stay as `Camera.consumeHitOffsetDraws`, because they are part of the shared
random sequence: `tests/street-camera.test.mjs` pins their count and bounds, and the replay tapes
and the reference gate pin the sequence. `tests/street-camera.test.mjs` digests were re-recorded
from the code before this change with the two phase fields left out of each sample (gates and
draw counts unchanged); `renderer-initial-state.json` lost the two keys.

## Owner records of artwork cells nothing reads

Removed: 18 of the renderer's 26 `ownerCells` records (cells 4 to 9 and 14 to 25), the `offset` field
of every record, and the writes to them in `ActorSpawner.assignAssetVariantStorageOwner`,
`resetEntityPool`, `SceneSetup.resetAuxiliaryPoolsAndStageLookup` and the per-cell loop of
`RenderGeometry.deriveEntityAndBackgroundRenderGeometry`. The eight records that remain are
`EDGE_MASK_ARTWORK_CELLS` (cells 0 to 3 and 10 to 13). Restore from the parent of the commit that
adds this entry.

Traced, not observed:

1. Readers of `owner`, `savedOwner`, `tile` and `offset` (`git grep ownerCells` in `src`, `tests`,
   `tools`): `offset` is read by nothing (the large-sprite loop that read `savedOffset` went with
   #426). `savedOwner` is read for cell 0 only (`RenderGeometry`, the prop's anchor). `tile` is read
   by `SceneFrames.updateScene` for cells 0 to 3 and 10 to 13 only, to fill the glyph 255 edge mask.
   `owner` is read only to compute those two. Every other cell's fields feed only each other.
2. Writers: `assignAssetVariantStorageOwner` (owner, from `artworkCells(variant)`), the two resets
   (owner and savedOwner to 255) and the `changed` loop (savedOwner and tile). None depends on a read of
   another cell, so skipping the unread cells changes no read value.
3. Pins: `tests/fixtures/geometry.json` and `tests/fixtures/asset-allocation.json` were re-recorded
   from the code before this change (snapshot e8f5582, the captures reduced to the eight surviving
   records, still drawing the random numbers of all 26 so the stream is unchanged; extents and call
   counts are identical to the previous recording) and the new code reproduces them exactly.
   `renderer-initial-state.json` lost only the 18 records and the `offset` key (filtered, all zeros).
   Never record these from the changed code.

## sceneCallbackFlag and rendererControl (named renderer states)

Replaced: `SceneRenderer.sceneCallbackFlag` by `boundaryResponseHeld` (`holdBoundaryResponse`,
`releaseBoundaryResponse`, `requestBoundaryResponse`), `rendererControl` by `propDoubledLines`
(`drawPropWithDoubledLines`, `drawPropWithSingleLines`); removed `Combatant.clearSceneBoundaryResponse`
and `markSceneBoundaryResponse`, `EntityMotion.triggerRendererBoundaryResponse`,
`ThrownObject.setRendererControlToNegativeTwo` and `ACTOR_RULES.impactRenderControl`.

Writer trace (every TypeScript reference, `git grep` in `src`, `tests`, `tools`):

- `sceneCallbackFlag`: one reader, the zero test in the boundary response (`motion.ts`). Writers:
  `controller.ts` twice and `session/players.ts` once (`++`, never zero afterwards), `combatant.ts` skid
  (`= 0` at its start, `= 1` before the stop), the boundary response itself (`= 10`) and
  `resetForNewSession` (`= 0`). Only zero versus non-zero was ever observable, so the counter is a
  boolean. (The original byte would wrap to zero after 256 increments; the TypeScript counter never
  did, and the boolean keeps that behaviour.)
- `rendererControl`: one reader, bit 0 for the prop's line count (`renderer.ts`). Writers: session
  reset and a prop's arrival (`assets.ts`) write 255, the impact effects (`game-actor.ts`,
  `thrown-object.ts` twice) write 254. Bit 0 set means doubled lines; the field starts clear.
- No original callback or table entry selects these writers (`analysis/script-callbacks.json` lists
  actor callbacks only).

Pins: the captures read the two values through `tests/adapters/session-probe.mjs` as 0/1 outcomes.
`geometry.json` (chains) and `asset-allocation.json` (hashes) were re-recorded from the code
before this change with the same projection (`sceneCallbackFlag !== 0`, `rendererControl & 1`);
`session-rules.json` and `session-residue.json` did not change; `renderer-initial-state.json` lost
the two keys and gained `boundaryResponseHeld` and `propDoubledLines` (both false). Frames: all 84
recordings present identical pictures.

## Entity storage with no reader (actionAuxiliary, actionParameter, actionCounter, callbackParameter, renderMode, boundaryMeasurement, requestedAssetVariant)

Removed: the entity fields `actionAuxiliary`, `actionParameter`, `actionCounter`, `callbackParameter` and
`renderMode`, and the pool fields `boundaryMeasurement` and `requestedAssetVariant`.

Writer and reader trace (`git grep` in `src`, `tests`, `tools`, `docs`):

- `actionParameter` and `callbackParameter`: initialised to 0 in the pool; no other writer, no reader.
- `actionAuxiliary` (reset to 0) and `actionCounter` (reset to 1) were written only by the pool
  reset in `assets.ts`; no reader.
- `renderMode`: written 4 when the player's entity is prepared (`assets.ts`); no reader.
- `boundaryMeasurement`: written by both anchor measurements in the boundary check
  (`motion.ts`); the only reader was `tests/geometry-capture.mjs`. The measured positions are
  still used locally (`outsideLeft`, `outsideRight`).
- `requestedAssetVariant`: written by the allocation search, the release and the replacement
  (`assets.ts`); the only readers were the allocation capture. The variants are passed as arguments.

Pins: `geometry.json` and `asset-allocation.json` were re-recorded from the code before this
change (pre-change snapshot `bd364f4`; pin commit `abc8ed6`) with captures that no longer read the fields; `entity-residue.json` lost only the keys
(`tests/recorded-entity.mjs` leaves the removed fields out of every record). The code after the
change reproduces all three exactly. Never record them from the changed code.

## workspaceCell

Removed: `Entity.workspaceCell`. Writers: the pool reset and the player's preparation, both `= 0`
(`assets.ts`); the one reader added it to the frame-cell offset of an edge-mask tile
(`render-geometry.ts`), so every tile was `FRAME_CELL_OFFSETS[cell] + 0`. The tile now is the offset.
Pins: `geometry.json` re-recorded from the previous code (pre-change snapshot `d99529b`; pin commit `8fe9f6f`) without the field, `entity-residue.json`
lost the key; the new code reproduces both. Never record them from this code.

## Player spawn record (`PlayerState.spawnMemory`)

Removed: the 20-byte spawn record kept per player (original `g_0000_7860` for the active player,
`g_0000_7874` for the alternate; offsets 30816 and 30836). Original trace (`decompiled/catalogue.json`
at `dos-verification-v1`, every memory reference to 0x7860-0x7887): only two routines touch the
bytes. `f_0000_0818` (the player switch) loads each player's byte and stores it into the other's, so the
record only travels with the player; `f_0000_0d06` (session initialisation) stores 0 into both. No
routine, callback or table entry reads a byte to decide anything, and no other address in the range
is accessed. TypeScript trace (`git grep spawnMemory` in `src`, `tests`, `tools`): the only
writers were the player record's initial value and `GameHud.initializePlayerSessionState` (both zeros);
the only readers were the `session-residue` and `ui-residue` pins, which now keep the original's 20
bytes themselves (`tests/pins/session-residue/session-residue-scenarios.mjs`,
`tests/pins/ui-residue/ui-residue-capture.mjs`), so `session-residue.json` and `ui-residue.json` are
unchanged. Removed in the commit "Name the scene colour, the waits and the player ordinals; drop the unread
spawn record".

## boundaryMode's high bit and frameDurationCopy

Removed (the commit after the one that narrows the geometry pin, `c143fde`):
the `boundaryMode & 128` checks in `motion.ts` (`turnOpponentAtStreetEdge`, `trackOpponentOffscreen`),
and `Entity.frameDurationCopy`, which becomes the flag `Entity.frameStarted` ("this is the frame's first
update"). Both fields were never recorded from the DOS original: `geometry.json` is a hash chain
computed from TypeScript (`geometry-capture.mjs`) and `entity-residue.json` holds the pool's initial
values.

Original trace (`decompiled/catalogue.json` and `program.json` at `dos-verification-v1`; field offsets
from `analysis/component-layout.json`; five bytes each, one per entity slot):

- `boundaryMode` is the byte array at 0x7831 (the layout calls it `callbackMode`). Every write is an
  immediate: `f_2819` (0x28c2, asset reset) stores 1; `f_474a` (0x478c) stores 1; `f_58a0` (0x58a2)
  stores 1 and `f_58a7` (0x58a9) stores 2; `f_5f8b` (0x5f94) and `f_6245` (0x6247) store 0. No other
  instruction addresses 0x7831 to 0x7835. The nearest string instructions with a data destination
  (`f_0526`, the start-up clear of 0x7540 to 0x7630; `f_2005`/`f_201e`, 0xd4a1 and 0xd4c7; the video
  and buffer routines from 0x3213 on, whose DI comes from constants or buffer pointers) never reach it.
  The only reads are the six comparisons in `f_2e18` (the TypeScript `motion.ts` checks). So the
  stored values are 0, 1 and 2 and the byte never has bit 7 set.
- TypeScript writers of `boundaryMode` (`git grep` in `src`): the pool's initial 0, `assets.ts` (Offscreen),
  `action-cycle.ts` (Offscreen), `combatant.ts` (Offscreen, EdgeBound) and `actor-world.ts` twice
  (None). Nothing writes `StopAtEdge` (3) either; it was removed in its own commit (below).
- `frameDuration` is the byte array at 0x7769 and `frameDurationCopy` the one at 0x3fa0. Copy writers:
  only `f_44c7` (0x4571), directly after the 0x456d store of the same register into the duration.
  Duration writers: `f_44c7` (0x456d, the same value as the copy), `f_4024` (0x4095) and `f_41b5`
  (0x41e6), both storing 0, and the decrement in `f_3fa5` (0x3fbf, only when the byte is not 0). The only
  read of the copy is `f_2e18` (0x2e56, 0x2e5a): the displacement of the frame is added up while copy
  equals duration. The TypeScript writers are `actor.ts` (both, to `frame.duration`), `action-cycle.ts`
  (`frameDuration = 0` when a request interrupts; the decrement guarded by `> 0`) and `assets.ts`
  (`frameDuration = 0`), plus the pool's initial 0 and 0.
- So the duration only ever counts down from the copy (never returns to it), or is set to the copy again
  with a new frame, or is zeroed. The two are equal exactly from the moment a frame is presented until
  its first countdown; a zeroed duration with a non-zero copy is unequal, and 0 with 0 (a slot never
  used, or a frame of length 0) is equal. The displacement is `motionRate * copy` when they are
  equal and 0 otherwise, so for a duration of 0 both give 0: "equal" only matters for a duration
  above 0, where it is precisely "not yet counted down".

Pins: `geometry.json` is re-recorded from the code before the change (pre-change snapshot `1a0c7ed`) by a
capture that draws only what the writers can store (mode 0, 1 or 2; a copy equal to the duration, or
the duration plus one, and equal when the duration is 0); the pin commit is `c143fde`. The code after the change
reproduces it exactly. Never record it from the changed code.

## BoundaryMode.StopAtEdge

Removed: the mode 3 and its branch in `turnOpponentAtStreetEdge` (`motion.ts`), which stopped an
edge-bound opponent at a street edge instead of turning it. Trace: the original's six writers of the
mode byte at 0x7831 store the immediates 0, 1 and 2 only (see the section above), so no routine,
callback or table entry selects 3; the TypeScript writers likewise set None, Offscreen or EdgeBound
(`git grep boundaryMode` in `src`). The geometry pin has drawn only 0, 1 and 2 since `c143fde`, so
`geometry.json` passes untouched. `stopEntityHorizontalMotion` keeps its other caller.

## GameActor.repeatWhileHeld and GameActor.attackHeld

Removed in ec9654c9 (#597 step 1): two methods of our own `game-actor.ts` that nothing called; the original's repeat routines the behaviors use stay. Restore with `git show ec9654c9^:src/game/actors/game-actor.ts`.

## Actor.createAnimation and Actor.transition

Removed in e21d3341 (#597 step 5): two abstract hooks of our own `Actor`, with one implementer; their bodies are `Actor.start`, `Actor.refresh` and `Actor.resume`, in the same order of effects. `git show 6ca55d3:src/game/actors/game-actor.ts` restores the classes.

## Stamina drain upper bound (`FIRST_NEGATIVE_HEALTH`, session)

Removed from `src/game/session/players.ts` in the commit that adds this entry: the constant `FIRST_NEGATIVE_HEALTH = 128`
and the test `player.health < FIRST_NEGATIVE_HEALTH` in `tickStageTimeOrDrainStamina`. The original held health as a signed
byte, where 128 and up is below zero, and stopped the clock drain there. The drain now runs while `player.health > 0`.

Writers traced, not observed. Every write to the player's health at 1796537 (`git grep -n "health *=\|health--\|health -"
src`):

1. `entities/assets.ts` (spawn): `definition.health`; every spawn definition in `src/game/actors/*/spawn.ts` holds 3 to 10.
2. `actors/actor-world.ts` `hurt`: `Math.max(0, health - damage)`, so never below zero.
3. `actors/props/thrown-object-actor.ts` (now `flying-heart-actor.ts`): the heart sets `MAXIMUM_PLAYER_HEALTH` (10).
4. `session/players.ts`: this drain, `health--` only while `health > 0`.
5. `entities/pool.ts` reset: 0.

No writer stores 128 or more or a negative value, so `health < 128` is true whenever `health > 0`. Measured on the 144
tape replays (an instrumented copy, #649): 0 wraps in 230 sampled health reads. Limit: a street that spawned an actor
with 128 or more health would need the byte rule back (`entry.ts` takes any number); none exists. The same dead
byte rule remains in `isDepleted` (`actors/actor-world.ts`), which is outside this commit's scope (see #653).

Restore with `git show <parent of the commit adding this entry>:src/game/session/players.ts`.

## Timeout prescaler byte mask (`EntityPool.advanceEntityTimeouts`)

Removed from `src/game/entities/pool.ts` in the commit that adds this entry: the `& BYTE_MASK` in
`this.timeoutPrescaler = (this.timeoutPrescaler - 1) & BYTE_MASK`. The original decremented a byte and tested it for zero.
The count is now a plain decrement. `ENTITY_TIMEOUT_PRESCALER` moved to `GameParameters.entities.timeoutStepUpdates` (16).

Writers traced, not observed. `git grep -n timeoutPrescaler src` at 1796537 finds three writes: the field's initial
value (16), the reset to 16 when the count reaches zero, and this decrement. The decrement runs once per update and
returns early unless the result is zero, which resets it to 16 in the same call; so the stored value is always 1 to 16
before the decrement and the result is 0 to 15, never negative. No other module writes it (`resetForNewSession` does not
touch it). Measured on the 144 tape replays (instrumented copy, #649): 0 wraps in 106 sampled calls.

Restore with `git show <parent of the commit adding this entry>:src/game/entities/pool.ts`.

## Attract-demo countdown byte mask (`AttractDemo.checkExit`)

Replaced in `src/game/flow/attract-demo.ts` in the commit that adds this entry: `attractCountdown = (attractCountdown - 1) & BYTE_MASK`
became an explicit rule, `attractCountdown = attractCountdown === 0 ? 255 : attractCountdown - 1`, with the demo's length
(160, the menu's idle count it used to inherit) and the reload value (255) named in `GameParameters.attractDemo`. Behaviour is
unchanged: the countdown never leaves 0 to 255.

Trace of the writers, not observed. `git grep -n attractCountdown src` at 1796537: initial and new-session reset (0),
`drawMenu` (0), the menu poll loop (`++`; the demo starts at `menu.idlePollsBeforeDemo`, 160, now stored explicitly in
`title-menu.ts`, the same value), and this decrement. When the countdown reaches 0 the demo finishes and its high-score table
polls `checkExit` again, so 0 is decremented: the wrap to 255 is REACHED in play (once the demo has expired), not at the
start. Evidence: `tests/score-display-waits.test.mjs` scenarios "demo expires inside the table" and "menu key inside
nested exit" fail if 0 does not become 255; an instrumented copy counted 2 such wraps in the attract tests and none in the 43
gameplay tapes (no tape starts a demo). A first attempt in this series removed the mask outright; those four tests caught
it. `#649` item 3 said the wrap occurs on the first poll of a demo: that was wrong, it occurs after expiry.

Restore with `git show <parent of the commit adding this entry>:src/game/flow/attract-demo.ts`.

The field has since been split (#886): `menuIdlePolls` counts the menu's idle polls up, `demoPollsLeft` is the demo's
(and its table's) count described above.

## Stamina gauge byte mask (`HudView.showStamina`)

Removed from `src/game/ui/hud-view.ts` in the commit that adds this entry: `(stamina & BYTE_MASK) > segments` is now
`stamina > segments`. The mask only mattered for a negative or 256-and-up stamina, which the gauge is never given.

Writers traced, not observed. The two callers (`session/hud.ts`: the player's health at line 137, the opponent slot's
health at line 221) pass an entity's `health`. By the health trace of the entry on `FIRST_NEGATIVE_HEALTH` above, every
write stores 0 to 10 (spawn definitions 3 to 10, `hurt` clamps at 0, the heart sets 10, the clock drain stops at 0), and
the gauge has ten segments, so the value is never negative and never above the gauge. Measured on the 144 tape replays
(instrumented copy, #649): 0 wraps in 160 sampled calls. A negative value would now fall through to "no segment filled"
instead of "leave the gauge as it was"; nothing produces one.

Restore with `git show <parent of the commit adding this entry>:src/game/ui/hud-view.ts`.

## Spawn-preset byte mask (`EntityPool.countActiveEntitiesAndPresetMatches`)

Removed from `src/game/entities/pool.ts` in the commit that adds this entry: `spawnPreset === (preset & BYTE_MASK)` is
`spawnPreset === preset`. Both stay open: a game may register presets beyond the shipped `SpawnPreset` enum (since the kinds-as-names change they are preset names, and a fresh slot's `spawnPreset` is undefined, the recordings' 0).

Writers traced, not observed. `spawnPreset` is written in `entities/assets.ts` (the spawn: a registered preset number) and by the
pool's initial value and reset (0, the player's). The argument comes from `streets/encounter.ts` (`presetOf`),
which looks the preset number up in the spawn registry (a game may register presets beyond the shipped enum); no other caller exists (`git grep countActiveEntitiesAndPresetMatches src`). The enum runs
from 0 to 21, so the mask never changed a value. Measured on the 144 tape replays (instrumented copy, #649): 0 wraps in 28
sampled calls.

Restore with `git show <parent of the commit adding this entry>:src/game/entities/pool.ts`.

## Height-frame byte mask (`EntityGeometry.updateEntityFrameFromHeight`)

Removed from `src/game/entities/geometry.ts` in the commit that adds this entry: the two `toByte(...)` around the
`animationFrame` the lane height selects. The frame is `(min(distance, 41) >>> 1) * 3` (0 to 60) while the actor is
above its lane baseline, otherwise 12 (the player standing on the floor row) or 0.

No wrap is possible, by the constants in the file (`MAX_JUMP_HEIGHT_STEP = 41`, `HEIGHT_FRAMES_PER_STEP = 3`,
`PLAYER_FLOOR_ANIMATION_FRAME = 12`): the largest value is 20 * 3 = 60. Writers of `animationFrame` elsewhere are
untouched. Measured on the 144 tape replays (instrumented copy, #649): 0 wraps in 149 sampled calls. The comment in
`entities/coordinates.ts` that said play reaches "the frames past 127" is reworded in the next commit.

Restore with `git show <parent of the commit adding this entry>:src/game/entities/geometry.ts`.

## The shared pass counter (`Actor.repeat`, now `carriedCountLeft`, #670, #930 item 15)

Removed from the ordinary stretches, kept where it is carried. A stretch that starts fresh, that nothing continues and that nothing sets aside and takes up again counts with its own `PassCount` (`this.countedPasses(passes)`, at least two passes, fewer throws): the bomb's fuse, the bulldog's barks, the bruiser's bumps, the Dribbler’s throw (`throwUpdates`), the dead actor's rests (`timedRemoval`), the lift's `slamDown`, and the player's death hold and knockdowns (`deathHold`, `lieDown`).

Writer trace, our code (`rg carriedCountLeft src`): the one count per actor is written by the first call of a stretch (null becomes passes minus 2) and by `begin()`, which clears it on every new selection; a reaction that replaces the action does not clear it. Each converted stretch is the only place its action calls it between two `begin()`s, and none is reached with the count live: the trace over all 88 recordings (23,016 starts, `trace-all`) saw every start of these stretches with the count empty, and no one of them left half way and taken up again. The reading agrees per start path: the bruiser's bumps run at `ByHitsOnly`, the Dribbler’s throw ends in `refresh()` and its `ThrowRelease` signal starts a new selection (the count is dropped either way, nothing resumes it), the lift's slam, the dead actor and the player's death and knockdowns lock (`ByNothing`), so no signal sets them aside; the bomb and the bulldog's barks can be replaced but nothing resumes them (the only resuming actions are the thug's `briefInterruption`, the bulldog's and the effect actors' own recoveries, none of which sets these stretches aside). The original (tag `dos-verification-v1`) has one counter byte for every actor; the count loops of these routines test it after their second pass, which `PassCount` keeps.

Kept, under the name that says it is carried: the granny (patrol laps used up by the shakes, hovers and turns inside its reward check), the gorilla (the throws' count left to the retreat walks), Shorty (the player encounter, started by a reaction, finishes the patrol's walks), the flying heart and the held combination's reaction (set aside by a reaction and replaced), and the lift's `|| isStaminaDepleted()` loop. An instrumented run of the random comparison (7,690 scenarios) found those counts started at one call site and continued at another.

Kept for another reason, the thug's five counted stretches (the fourth-strike loops of the margin, slow and repeated attacks and the retreat walks of the fast and slow attacks) and its patrol laps: the player's jump inside a retreat. Every thug strike ends at `ByAnything`, so the player's `Jump` signal selects `briefInterruption` (`ByNothing`, the stretch set aside); that selection's `begin()` clears the count, and `briefInterruption` ends with `resume()`, so the resumed retreat counts from its start again: more passes than it had left (measured: pass 2, 3 and 4 of a three-pass stretch with the count empty in between, five times in the pins). A count local to the stretch carries on where it was, which turns two pins red when only the fast attack's retreat is converted: `actor lifecycle: street 4 entry 0 seed 5` (updates 280 to 319) and the digest of `two-player alternation and held attacks` in `tests/unit-play.test.mjs`. No recorded tape jumps at a thug inside these stretches, so the trace over the tapes found none taken up again; the pins play it and no tape does. This is the reason the counter exists; the other four stretches have the same exposure by reading and stay with it although no pin shows it.

Restore the old form with `git show <parent of the commit adding each converted stretch>:<file>` (the commits are named "... count their own passes").

## The sound no-restart flag (`Actor.sound`, #670 item 1)

Removed: `SOUND_NO_RESTART_FLAG = 128` and the `selection % 128` it needed. Writer trace: every cue an actor requests is a `SoundCueId` (23 cues, largest selector 23), taken from authored move data; the only request that ever carried the bit was the audio-cues capture's `21: [6, 139]` (128 + 11), which is now sent as 11. The flag could not change a result: it ignored a request for the cue already playing, and a request for the cue already playing has equal priority and is ignored by the strictly-greater test anyway.

## The thrown objects' shared death, signal and timeout (`ThrownObjectActor`, #715)

Removed: `ThrownObjectActor` (one class under the bomb, the heart, the purse and the invisible projectile) and with it `deathResponse` (health at or below zero starts `bombFuse`), the start modes a kind can never receive and the default `signalResponse` and `timeoutResponse` of the four. Each kind keeps what it can reach: `BombActor` (fuse, and the bounce when the player's grab hits it), `FlyingHeartActor` (the pickup), `GrannyPurseActor` and `InvisibleProjectileActor` (`flyUntilHit`, `ProjectileActor`). The spawn mode is no longer passed on: a bomb starts fusing, a heart starts hovering, a purse flies, so there is no switch on a mode any more. (The engine still asks every actor once for its start with \`Default\`, to keep as the resume selection, \`Actor.initializeBehavior\`; only \`resume()\` reads it, and no script of these four calls \`resume()\`, so the answer is never used.)

The writer trace at `20e2043a` found two launch sites in `src`. Shorty’s drop (`git show e8e7a214`) selected `Bomb` with `SpawnBehavior.Bomb` or `FlyingHeart` with `Collectable`. Granny’s throw (`git show d2421dbb`) selected the purse with `Default`. No street, cast or reward named `InvisibleProjectile`. Only the spawn code (`git show 8be6e8c2`) wrote a prop’s health, setting it to 3. `loseStamina` is called by the player, `combat/`, the thug and the bulldog, never by a prop or by a hit on one (`bonusBounce` does not call it), so `deathResponse` never runs. `broadcast` skips every `ArtworkVariant.Prop` actor, so no prop receives a signal (the bomb only sends `Blast`); the presets carry no `timeoutSeconds` and the stage timer skips props (`streets/encounter.ts`), so no prop times out. Only the bomb can be struck: it is interruptible while it fuses and accepts `Impact.Knockback` (the player's forward-throw grab); the heart, the purse and the projectile lock their action when they start and a locked actor is never a target.

Original (tag `dos-verification-v1`), writer trace of the entity health byte `75FD` (decompiled instructions, `decompiled/program.json`): the reset fill at `0000:0561` (before any entity exists), the descriptor initialisation at `2846` (roles 9, 16, 17 and 19 start at 3), the player-only drain at `096F` and refill at `50D1` (`BX` is the player slot `7577`) and the script opcode 66 `subtract_health` at `4EB0` for the entity being updated. The four roles share one action set (9 in `ENTITY_DESCRIPTORS`). Walking every root of set 9 in the tag's decoded script list (`ACTION_INSTRUCTIONS`, 1,398 instructions; fall-through, jumps, branches, counted and random branches, single-return calls, both callback replacement scripts; all columns of the set's command table taken as roots) reaches 120 instructions and no `subtractHealth`; the 19 in the game are reachable only from sets 0, 1, 2, 5, 6, 7, 8, 12 and 14. No original callback or table entry lowers the health of one of these entities.

Known limit: the old command banks could be read past their end into the neighbouring bank (tag `docs/actors.md`: not a supported behaviour); set 8, the neighbour below set 9, does reach `subtractHealth`. Our code never models that read (an `Impact` with no entry in an actor's table is refused before it is selected), so this removal changes nothing about it, and it was not executed on the original.

Pins: nothing is copied. `tests/props-play.test.mjs` plays the four objects as the game does, update by update (positions, picture, mode, the player's position and health, score, sound): Shorty's bomb blasting with the player near and far and facing either way, the player's forward throw grabbing it at three moments of the fuse and bouncing it away for 500 points until it leaves the screen, Shorty's heart picked up and left alone, the granny's purse hitting and missing. It was recorded on the shared class (948b6ea, named in `tests/fixtures/props-play.json`) in its own commit before the split, and the split passes it unchanged. The original's own `bomb` tape (Level 7, checkpoint 1) shows the bomb's drop and blast; no tape shows the grab, the heart or the purse. The recorded scenarios that can happen run on the real classes against the unchanged values: the purse's and the invisible projectile's flights (`effect GrannyPurse/InvisibleProjectile` in the lifecycle fixture), the heart's pickup scripts (the four `collectable` yield sequences, whose recorded selection label `spawn:default` is read from the heart's single start through `recordedIdentity` in `tests/adapters/yield-trace.mjs`) and every fight with Shorty (bomb and heart as the game launches them). Six lifecycle scenarios, `effect Bomb` and `effect FlyingHeart` for seeds 3, 8 and 21, were recorded with a start the game cannot give (the default flight, for a bomb and a heart); they stay in `tests/fixtures/actor-lifecycle.json` untouched and `tests/unit-lifecycle.test.mjs` names them in `NOT_PLAYED` with the reason, and fails if the list names a scenario that is not in the fixture. The props family digest and the audio-cue catalog read the three new moves modules as the one recorded table through `thrownObjectMoves` in `tests/adapters/legacy-names.mjs`.

Restore with `git show <parent of the commit adding this entry>:src/game/actors/props/thrown-object-actor.ts` (and `thrown-object-moves.ts`).

## The scratch bytes `EntityPool.interactionNear` and `interactionFar` (#721)

Removed from `src/game/entities/pool.ts`, with their two writers: the hurt extent's edges in `EntityGeometry.overlapsEntityInteractionHorizontally` (now `hurtExtentOf(candidate)`, a result) and the facing comparison in `Actor.face` ('linked' and 'linked-bearing', a local).

Reader trace in the original (`game/badstr.exe`, `dos-verification-v1`): the data offsets 30101 (near) and 30102 (far), 0x7595 and 0x7596, appear as direct operands only in the routine bodies that write them. Near: writes at file offsets 0x37b8 and 0x37dd, one read at 0x37f6, all in the hit-test routine. Far: writes at 0x37ad, 0x37c2, 0x37d3, one read at 0x37ba, 0x37f0 in the same routine, and a write at 0x4c50 with its read at 0x4c5e (the facing comparison, `cmp al,[7596]`). Eleven occurrences in all, every read follows its own routine's write; no other code touches the bytes. They are scratch registers of two routines. TypeScript: no reader in `src/` (the full-source search of #721). Tests keep recording the two values through `tests/adapters/recorded-interaction.mjs`, which shadows them from `hurtExtentOf` and the facing comparison; the pins are unchanged.

Restore with `git show <parent of the commit adding this entry>:src/game/entities/pool.ts` (and `geometry.ts`, `actors/actor.ts`).

## The hit-response countdown (`SceneRenderer.responseUpdates`, #783)

Removed from `src/game/rendering/scene/renderer.ts`: the countdown (`requestResponse(updates)`, `advanceResponse`, `responsePending`) and its three request lengths (20 for a blast or a break-free, 5 for the gorilla's blow, 10 for the street edge). `HitResponse` (`src/game/rendering/scene/hit-response.ts`) holds whether the next frame shakes, with the street-edge latch.

Writer trace in our code before the change (`rg` over `src`): `requestResponse` was called from `Actor.setPlayerAttackerHeading` (20; its two callers, the bomb's blast and the break-free, are the only places the heading is set), the gorilla's blow (5), the street edge (10, once, behind the latch), and the reset (0); `clearResponse` from the shake itself and the stage start; `advanceResponse` from `BackgroundWorld.advanceCamera`, once in every frame's scene update. Readers: the shake (`frame.ts`, pending is "not none") and the scenery draws (`updateStreetCues`, now the test adapter `tests/adapters/recorded/dos-scenery-draws.mjs`), nothing else; the original's further readers (the phase mix in `bands.ts` and `render-geometry.ts`, tag `dos-verification-v1`) were removed with the phase bytes earlier.

Original (tag `dos-verification-v1`, `docs/globals.md`, the byte `0000:7626`): written by the component initialisation (0), `game-actor.ts` (20), `gorilla.ts` (5), `motion.ts` (10) and the controller (255, none); read by the scene update (decrement, 0 becomes none) and the shake (any value without the high bit shakes). The shake runs after the update in the same frame, so a request of any length from 1 up is one shake at the next frame, and the 0 a new session starts with is pending until that frame and does not shake. Every request is made between frames (the actors' update, the motion step) or inside the update before the shake; none is made after the shake in a frame. The lengths therefore have no effect on the game: one request is one shake, two requests before a frame are one.

The countdown lives on in the tests, where the pins record it: `tests/adapters/recorded/dos-hit-response.mjs` wraps one game's hit response and the camera step and keeps the byte as the original did (pending for the scenery draws, its count for `responseCountOf`). `tests/frame-shake.test.mjs` fails if one request gives two shakes or none, or a new session shakes. The present comparison and the random sequences on all 88 recordings are the proof on play.

Restore with `git show <parent of the commit adding this entry>:src/game/rendering/scene/renderer.ts` (and `background.ts`, `actors/actor.ts`, `actors/gorilla/actor.ts`, `entities/motion.ts`, `rendering/scene/frame.ts`).

## The eight fire samples of each player (`FireHistory`, #786)

Removed from `src/game/input/controls.ts`: each player's byte of the last eight fire samples (newest at the top bit, shifted right once per poll) and `readFireHistory`'s OR of the two bytes. The game keeps `fireHeld`, whether Attack is down.

Writer trace (ours): `GameInput.readActiveControls` shifted in the same sample for both players, and `resetForNewSession` cleared both; nothing else wrote the byte. Reader trace: `readFireHistory` and `isFireHeld` looked at the top bit only (`pressed` / `isFireHeld`); `controller.readFire`, the high-score wait and the name entry were the only callers, and none read another bit.

Original (tag `dos-verification-v1`): the bytes are `g_0000_756f` and `g_0000_7570` (docs/globals.md), written by `readActiveControls` (rotate through carry, bit 7 gets the current fire; the carry out is the history's old bit 0) and read by `readFireHistory` at `0000:2704`, which ORs the two and whose callers (`0000:0724`, `0732`, `0e89`, `2412`, `243a`, `2652`) test only the sign flag, i.e. the current fire (docs/semantics.md, docs/analysis/input.md). The older seven samples were never read.

Two players, one set (`GameInput.players[2]`, same commit series): the writers of a player's mask or fire sample were `readActiveControls` (the same values to both) and `resetForNewSession` (both to zero); the readers were the player actor (`players[activePlayerOrdinal - 1].controls`, whose `^= Horizontal` changes a local copy, not the stored mask), `isFireHeld` and the tests. Nothing wrote one player's copy alone, so `GameInput.controls` and `fireHeld` are one set; in the original the two copies sit at `7571`/`7572` and `756f`/`7570` (docs/analysis/input.md: 'identical positive masks').

Pins: `tests/adapters/session-probe.mjs` watches `readActiveControls` and `resetForNewSession` and keeps the byte itself (`fireByteOf`, `setFireByte`, `readFireHistoryOf`), so every recorded value is unchanged.

Restore with `git show <parent of the commit adding this entry>:src/game/input/controls.ts` and `fire-history.ts` from the parent of #786's first commit.

## `FrameState.Uninitialized` (#739)

Removed in a5b5be4f: a constant naming a byte (255) of the original that no TypeScript code wrote or read. Restore with `git show a5b5be4f^:src/game/entities/motion-rules.ts`.

## `MotionPhase.Inactive` and the idle byte values (#739)

Removed from `src/game/entities/motion-rules.ts`: `MotionPhase.Inactive = 255` and `isMotionRunning` (a byte below 128 moves the actor). `entity.motionPhase` is now undefined (still), `'continuous'` (the original's 127, which never counts down) or the number of updates left. Writer trace (`rg motionPhase src`): the only stores are 0 (pool start and reset, `stopEntityHorizontalMotion`, `leaveStage`), 20 (`RESTARTED_MOTION_PHASE`, vertical steps), `Continuous` (a speed frame), `Inactive` (a stopped frame, a selection, a spawn, the end of a countdown), a count one lower than a running value, and a launched actor's copy of its creator's. No writer stores 128 to 254, so `>= 128` and `=== 255` behave alike and the one idle value can be `undefined`. The only reader is the motion step in `entities/motion.ts`. (The field is now named `motionUpdatesLeft`: the number of updates the actor keeps moving, `'continuous'`, or undefined; its type is `MotionUpdates`.) The entity adapter (`tests/adapters/recorded/recorded-entity.mjs`) maps undefined to 255, 'continuous' to 127 and, reading a fixture or a captured random byte, every byte from 128 up to undefined; no fixture changes.

Restore with `git show <parent of the commit adding this entry>:src/game/entities/motion-rules.ts`.

## `EntityRole.Unused`, `EntityRole.Player` and `isUnusedEntityRole` (#739)

Removed from `src/game/entities/entity-slots.ts`. A free slot has no role (`role` is `undefined`); the player's role is `EntityKind.Player`. Writer trace (`rg "role = " src`): the only writers of the free value were `Actor.remove`, `ActorSpawner.releaseEntityAssetStorage`'s speech-bubble release, the pool reset and the scene reset (`scene/setup.ts`); spawning writes a kind below 128. Every reader asked one question, "is the slot free?" (the pool's free-slot search and `inUse()`, `hud`, `geometry` candidates, the render views), so each now compares with undefined. The recorded 255 lives in the entity adapter (`tests/adapters/recorded/recorded-entity.mjs`), and the captures that wrote 255 write undefined or go through `setRecorded`.

Restore with `git show <parent of the commit adding this entry>:src/game/entities/entity-slots.ts`.

## `UNREFERENCED_HIT` and `InteractionId.Unreferenced` (#740)

Removed from `src/game/actors/interactions.ts` and `families.ts` (`interactionsOf` no longer fills it in). Reader/writer trace (`rg "Unreferenced|UNREFERENCED_HIT"` over `src`, `tests`, `tools` at the parent commit): no move or actor requests it as `definition`, and no recorded fixture holds it as a struck hit; the only users were the table (which kept index 25 filled so the later hits keep their recorded numbers) and the geometry pin, which draws over all 29 recorded entries. Original trace at tag `dos-verification-v1`: the hit lookup `findEntityForDescriptor` (original code 0000:3493 to 0000:34e0) has one caller, the call at 0000:486b in the handler of entity opcode 0x76, `link_selected_entity` (handler at 0000:484f; `docs/call-graph.md` line 291, `analysis/entity-opcodes.json`), whose descriptor is an inline operand byte of the script. Every such record in the retained extractions has a descriptor other than 25: the 54 `linkSelectedEntity` records of `tools/verification/actors/action-programs.ts` use 0 to 11, 13 to 24 and 26 to 28; the 52 of `tools/verification/data-codecs/data-scripts.ts` use 0 to 11, 13 to 24, 26 and 27; the `definition:` literals under `src/data/` at the tag agree. Checked that way: the call graph, the opcode table and both extractions. Not checked: a fresh decode of the script bytes in `game/badstr.exe` (the extractions are what the tag retained), and a computed (non-operand) descriptor, which the single call site's inline operand rules out but no run exercised. The same sets lack 12 (`guard`): that hit is still defined, and no move requests it either.

Both now live in `tests/adapters/recorded/hit-numbers.mjs` (`RECORDED_HITS`, with the definition kept there).

Restore with `git show <parent of the commit adding this entry>:src/game/actors/interactions.ts`.

## Artwork variants 3 (lower band) and 6 (three columns): no kind selects them

Removed from `src/game/entities/artwork-rules.ts` in the commit that adds this entry (the branch
`work/footprints`): `ArtworkVariant.LowerBand`, `ArtworkVariant.ThreeColumns`, `ASSET_VARIANTS` and
`hasShortActionBank`. The recorded fixtures still number the variants 0 to 9, so
`tests/adapters/recorded/recorded-variants.mjs` rebuilds the two from their neighbours and owns the
numbered list; the entity-residue pin computes the short-bank flag in its capture.

Writers traced, not observed:

1. **TypeScript writers.** Before the commit, a variant reached an actor from three places only: the
   role table (`src/game/actors/families.ts`, field `artwork`), the swap names in
   `src/game/actors/shared/combat-moves.ts` (`AssetVariantId.Narrow` is `TallLeft`, `.Wide` is
   `UpperBand`, `'previous'` restores a held one) and the default of a free entity record
   (`pool.ts`, `TallLeft`). None names the two; `git grep` for the names found only their definitions
   and the two comments that said so.
2. **Original writers.** Tag `dos-verification-v1`, `decompiled/program.json`. The variant byte table at
   DS:7602 is written at 0000:17d0, 27ec, 288b, 4012 and 4e00 to 4e94. Of these, 27ec, 4012, 4e00 and 4e94
   store 0xff (free); 17d0 initialises; 4e16, 4e41 and 4e7a save and restore the byte; 288b stores
   the requested variant from the work byte DS:758f. That byte is written at 2a0d (the requested variant
   passed in AL), 2b0e (the entity's current variant) and 4e1e (a restore). A spawn's request comes
   from the per-kind table at DS:3c39 read by 0000:2819 (`MOV AL,[SI+0x3c39]`); `tests/pins/` records
   those bytes as `assetVariant` of each role, and none of the 22 roles holds 3 or 6.
   Swap requests are the immediates the move sheets name, 0 and 2, pinned by `tests/move-sheets.test.mjs`.

Limit: the original's literal sites for requests through 2a0d were not each decoded; the claim rests on the
recorded role table and on the move sheets (which name every swap the TypeScript performs). The one other
reader of variants 3 and 6 is the conflict relation, which the layout pin (`tests/artwork-layout.test.mjs`)
keeps over all ten.

Restore with `git show <the commit before this one>:src/game/entities/artwork-rules.ts`.

## The `TallLeft` denial flag of the allocator

Removed from `ActorSpawner.findEntityUsingAssetVariantOrGroup` (`src/game/entities/assets.ts`) in the commit
that adds this entry: the clause `retryLater: variant === ArtworkVariant.TallLeft` of a denied try, and with it the
allocator's scan loop (now `placeVariant` in `artwork-rules.ts`). The rule is now
"a denied request waits when its variant has no twin".

Writers traced, not observed:

1. **Readers.** `retryLater` has one reader, `spawn` (`accepted: !retryLater`); the
   flag of the first try was always discarded when the variant had a twin, because the twin was tried next and
   its result returned.
2. **When the clause could be true.** Only when the variant being tried is `TallLeft` as the _twin_ of a request,
   i.e. a request for `TallRight`. Requests come from the role table (`families.ts`: no `TallRight`),
   `AssetVariantId` (`Narrow` is `TallLeft`, `Wide` is `UpperBand`), and `'previous'` (the variant held
   before, which is whichever the actor was granted: a tall actor may hold `TallRight`, and a request to return
   to it denies as `TallRight` then `TallLeft`).
3. **That last case is real.** A dribbler or a gorilla that took `TallRight` and asks for `'previous'`
   makes the request `TallRight`. Its reader is the swap, not `spawn`: `replaceAsset`
   returns `available`, never `retryLater`. So the flag is dead for swaps and for spawns.
   The pin (`tests/fixtures/asset-allocation.json`) records the flag for a `TallRight` request; its capture
   maps that one request (`outcome` in `asset-allocation-capture.mjs`).

Restore with `git show <the commit before this one>:src/game/entities/assets.ts`.

## The `guard` hit (`InteractionId.Guard`, recorded hit 12) (#846)

Removed from `src/game/actors/player/hits.ts` and `interactions.ts`: the player's hit that delivers an `Impact.Guard` (height -30, near 26, far 66, no damage). Trace in TypeScript (`rg "InteractionId.Guard|'guard'" src tests tools` at the parent commit): only its definition; no move or actor names it as `definition`. Trace in the original at tag `dos-verification-v1`: the same single caller of the hit lookup as for the unreferenced hit above (0000:486b, entity opcode 0x76), and neither the 54 `linkSelectedEntity` records of `action-programs.ts` nor the 52 of `data-scripts.ts` nor the `definition:` literals under `src/data/` at the tag carry descriptor 12. Same limits as there: the extractions the tag retained, not a fresh decode of `game/badstr.exe`. `Impact.Guard` itself stays: the impact responses handle it and tests and `compare-builds` request it directly; no hit delivers it any more. The definition lives on in `tests/adapters/recorded/hit-numbers.mjs` so the recorded numbering and the geometry pin keep their 29 entries.

Restore with `git show <parent of the commit adding this entry>:src/game/actors/player/hits.ts`.

## The `Impact.Guard` impact and the held guard (#861)

Removed from `src/game/actors/action.ts` (`Impact.Guard`), `combatant.ts` (its response), `combat/locomotion.ts`
(`heldGuard` and the two frames `guardDuck` and `guardReady`), `player/actor.ts` (the player's response to the impact, a
press of attack, up, down and left; the button combination itself is the player's input and stays), `player/moves.ts` (the
`heldGuard` move table), `shared/pose-sheet.ts` (the roles `guardDuck` and `guardReady`) and `pose-ref.ts` (the seven
fighters' borrowed poses for those roles).

Writers traced:

1. **TypeScript writers.** An actor receives an impact only through `requestImpact`, called with the impact a hit's
   definition names (`InteractionId` hits), by `tools/gates/compare-builds.mjs` (a random member of the build's impact list) and by
   tests. The only hit that named `Impact.Guard` was removed with the entry "The `guard` hit" above (no move or actor named it;
   its trace there). `rg "Impact.Guard|heldGuard|guardDuck|guardReady" src tools tests` at the parent commit finds the members
   removed here, the test adapters, and `tests/yield-sequences.test.mjs` (two pins that run `heldGuard`).
2. **Original, at tag `dos-verification-v1`.** Impact 23 is delivered by one descriptor, hit 12; agent-actors' trace on #847
   (the Guard impact and the hit's entry) found no action program, data script or `definition:` literal that selects descriptor 12,
   and no other writer of impact 23. Same limits as the hit's entry: the extractions the tag retained, not a fresh decode of
   `game/badstr.exe`.
3. **Players' side.** The player's response to the impact would have been selected only by an impact delivered to the player;
   nothing delivers one.

`compare-builds` leaves the member out of the impact list it draws from, so a build that still has it indexes the same list. The
recorded numbering keeps the impact (`tests/adapters/recorded/event-numbers.mjs`), and the routine, with the roles it used and the
poses they reached, lived on in `tests/adapters/recorded/held-guard.mjs` for the yield pins until they became the game's own baselines; it is gone with its two scenarios.

Restore with `git show <parent of the commit adding this entry>:src/game/actors/combat/locomotion.ts` (and the files above).

## Invisible Shorty's last five poses (`BlankE` to `BlankI`) (#861)

Commit `eefe57e4` removed five blank poses from Invisible Shorty’s sheet. One shared the body box of the first four poses and four had their own. The surviving poses are now `WalkFeetTogether`, `WalkLongStride`, `WalkFrontFootRaised` and `OpenCoatToDrop`.

Readers traced:

1. **TypeScript.** At the parent commit `rg "Blank[E-I]" src tests tools` found the sheet, the recorded pose order and `recorded-hurt.mjs` (tests), and `BlankH` in `pose-ref.ts`: the pose Bruiser showed ducking from the player's guard. That reader went with the guard impact (see "The `Impact.Guard` impact and the held guard"). No move names the others: Shorty's moves show the sheet through the roles `stance`, `walkSecond`, `walkThird` and `openCoat`, which are the first four poses.
2. **Original, at tag `dos-verification-v1`.** In this tag Invisible Shorty inherits Shorty’s behavior without overriding the poses (`git show c13d229b`). The file `analysis/artwork.json` lists nine blank frames for it, which is how the sheet got nine poses. Shorty's script reads the frames of its own sheet by the four roles; a fifth to ninth frame could be reached only by a part that plays the player's pose numbers on this sheet, and the only such part found is the guard duck of Bruiser (above). Same limits as the other entries: the extractions the tag retained, not a fresh decode of `game/badstr.exe`.

The recordings number the poses in one table laid end to end, so removing five poses would move every later number. `tests/adapters/recorded/pose-stand-ins.mjs` keeps them (`REMOVED_POSES`, with the geometry the game had) in their place in the recorded order; the pose tables and numbers the pins digest are unchanged.

Read the complete pose sheet before the deletion with `git show 99e3ce92`.

## Player moves kept only for research: `shortPunch`, `alternatePunch` and `shortStrike`

Removed from `src/game/actors/player/attacks.ts` (three routines of `PlayerAttackMoves`) and
`src/game/actors/player/moves.ts` (their three move tables) on branch `work/dead-moves` (two commits: the first removed
`shortPunch` and `alternatePunch`, the second `shortStrike`). Each carried "Recovered interior entry; retained for
original-program correspondence". Other moves still show those poses, now named `ComboFirstPunch`, `ComboSecondPunch`,
`GrabArmsExtended` and `GrabLeanBack`.

Writers traced:

1. **TypeScript writers.** A player routine starts only through `PlayerActor.attackMove(name)`, `movementMove` or
   `reactionMove`, which index the move classes by a typed name. Attack names come from `FAMILY_STRIKES` and the
   literals `'forwardThrow'`, `'sweep'`, `'jumpKick'` in `player/actor.ts`; none of the three is among them. At the parent
   commit `git grep` for the names found the definitions and `tests/audio-cues/catalog.json` only (below); no string-keyed
   dispatch reaches `PlayerAttackMoves`.
2. **Original, at tag `dos-verification-v1`.** The original picks a script as `ACTION_SCRIPTS[action & 127]`
   (`tools/verification/actors/commands-reference.ts`, `assets-reference.ts`); the action number is `actionForCommand`: the
   bank cell `COMMAND_ACTIONS[set].commands[command & 127]`, the bank's `fallback`, or for the player's attack commands 16 to 31
   the stage row (`command-actions.ts`, `actor-profiles.json`). `native-correspondence.json` gives the entries: `shortPunch`
   353 (= `ACTION_SCRIPTS[2]`), `alternatePunch` 358 (= `[3]`), `shortStrike` 579 (= `[9]`, `[13]` and `[20]`). No script step jumps
   to 353 or 358; `typescript-call-graph.json` lists `original_entries: []` for all three and `script-callbacks.json` selects
   none.
   - Actions 2 and 3 occur in none of the 17 command banks, 17 fallbacks or 11 stage rows (enumerated by script): dead.
     The death restart passes _command_ 3, which goes through the bank like any other.
   - Action 9 occurs nowhere either. Actions 13 and 20 occur in banks 9 to 16, the sets of GrannyPurse, FlyingHeart,
     InvisibleProjectile and Bomb (9), KarateHands (10), Basketball (11), Bruiser (12), SpeechBubble (13), Biker (14),
     InvisibleShorty (15) and Shorty (16). The commands that select them are 104 and 111 (set 9), 72, 79, 96 (10), 70, 77, 94
     (11), 69, 76, 93 (12), 41, 48, 65 (13), 38, 45, 62 (14) and 10, 17, 34 (15 and 16).
   - Commands an entity can be sent: the descriptor base commands (255, 40, 15, 90, 30, 80, 3, 20, 8: none of them above),
     the timeout and death commands (3, 7, 131, 135), the opcode-73 broadcasts (10, 11, 25: from the player's jump, the
     bomb's blast and the throw release) and the Impact numbers of the interaction table (7, 12 to 24). Only two meet a cell:
     the jump broadcast 10 and the Stagger impact 17, both at InvisibleShorty and Shorty (cells 10 and 17 of sets 15, 16).
   - Neither is accepted. `updateEntityRequestedActions` accepts a broadcast (an interrupt request) only while the receiver's
     action mode is Interruptible, and `candidateAcceptsInteractionAction` refuses a Locked candidate; both variants of Shorty set the
     Locked mode as the first act of their script (`patrol`), and nothing in their moves sets it back. The TypeScript
     shorty has no response to either, which is the same refusal (`unsupportedResponse`, `acceptsRequest: false`).
   - The first update, settled. (1) Nothing but the stage script creates Shorty or invisible Shorty (the street
     scripts' `scene.spawn`; no routine launches either preset: `launch` is used only for the bomb and the heart). The
     stage script runs in `advanceEncounters`, before the entity pass of the same update (`runStageFrames` at the tag,
     `stage-play.ts` here), never during the pass. (2) A record made that way starts Interruptible
     (`initializeEntityActionState`, `assets-reference.ts`; `entities/assets.ts` here), not Locked: only the linked
     spawn of opcode 75 sets Locked (`action-reference.ts`), and no shorty is made by it. So the window is real in the
     record, but (3) it is closed by order: the pass `advanceEntityActionFrames` visits every record in use, including the
     new one (its frame duration is 0 and its lock ticks are below 2), and its script's first act is the Locked mode; the
     broadcast of a jump in that pass only sets `pendingCommand`, which `prepareActions` reads after the whole pass. A
     Stagger hit is tested during the player's step, which is the last of the pass (the player holds slot 0, every
     other record steps before it), so a candidate that was created this update has stepped and is Locked. Both programs
     have the same order, so no difference arises: the original and ours both ignore the jump and the hit.
   - What this rests on: the stage script and the entity pass order above (read from both sources, not observed in a
     run), and Shorty's first step setting Locked, which the all-actor comparison at the tag exercised.

Evidence kept: `tests/audio-cues/catalog.json` lists "player.shortPunch" and "player.alternatePunch" among the requesters of
cue 15. The catalog and the player-family pin are generated from the move tables, so
`tests/adapters/recorded/legacy-names.mjs` exports `removedMoves` (built from the game's own pieces) and the catalog and the
pin add the three tables back in their old place; the committed catalog and pin are unchanged.

Restore with `git show <the commit before this one>:src/game/actors/player/attacks.ts` (and `moves.ts`).

## `framePhase` is the flag `poseChanged`

Replaced in 832c4ecc: `FramePhase` with its third value (255, "no phase yet", which nothing read) is the flag `Entity.poseChanged`; the recorded form still presents 0, 1 and 255 (`tests/adapters/recorded/recorded-entity.mjs`) and the pins are unchanged.

## The height frame of every actor but the player (#848)

Removed from `EntityGeometry.updateEntityFrameFromHeight` (`src/game/entities/geometry.ts`): the value it stored in
`Entity.animationFrame` for an actor that hangs above the street line, three frames for each two rows (at most 41 rows, so at
most 60) between the actor's row and its ground row, and the constants `MAX_JUMP_HEIGHT_STEP` and `HEIGHT_FRAMES_PER_STEP`.
What is left is whether the player stands on the floor line: `Entity.onFloorRow` (the original's 12 against 0, kept in `tests/adapters/recorded/recorded-height.mjs`), set by `EntityGeometry.updateFloorStanding` (formerly `updateEntityFrameFromHeight`).
The change of the actor's picture mark (`poseChanged`) stays where it was, so no picture can change from this.

Readers: the original's byte at DS:7607 is read by three routines, `1000:2bd4` (render geometry: only variant 8, the player, takes
its 9-row origin from it), `1000:7c1b` (slot 0, the player) and `1000:347c` (`EntityFrames.updateEntitySpriteFrames`, function
33c0): there a non-zero value skips the rebuild of the tile cache at 3337, for every entity. In the game that cache does not
exist; the pose is selected from the actor's pose names. Writers: 28ac (initialisation to 0), 36ef/3703/370a (the height branch),
4682 and 4e61 (clears). In TypeScript the only readers are `motion.ts` (the player's moving ground offset) and
`rendering/scene/frame.ts` (the player's origin correction): both read the player's record only.

Evidence: the counting copy over the 141 replay tests found non-zero values for enemies thousands of times (gorilla 2988,
bulldog 1614, speech-bubble 578, granny 464, thug 468, black-belt 328, biker 120, bruiser 42, dribbler 40), and none
of them was read. The recorded `heightOffset` of every actor in `tests/replays/visible.mjs` (and the `animationFrame` of
`recordedEntity`) is `recordedHeightFrame` of `tests/adapters/recorded/recorded-height.mjs`: importing it wraps each call of
`updateFloorStanding` and clears at the same places as the original (a new actor, a swapped artwork, a pool reset). Run
side by side with the stored value, before the stored value was removed, the two agreed for every live actor in every frame of
the 88 recorded tapes (44 in each colour mode): 221,340 actor-frames compared, 67,592 of them with a height other than 0, 11,684 of
those an actor other than the player. What this does not prove: that a stale picture from the skipped tile-cache rebuild at
1000:347c cannot occur; only the 88 recordings (and these replays) show that it does not.

Restore with `git show <the commit before this one>:src/game/entities/geometry.ts`.

## `unsupportedResponse` and `acceptsRequest`: a response that is none

Removed in 2206f89c (work/interruption): the `acceptsRequest: false` flag of a selection. `impactResponse` and `signalResponse` now return nothing for what an actor does not react to (`Actor.reactsToImpact` asks), and a request without a selection stays pending and is ignored exactly as before; the original has the same shape (a command-bank cell without a command is no response). Restore with `git show 2206f89c^:src/game/actors/actor.ts`.

## Shorty's encounter count is a yes or no (`linkCount` became `hadEncounter`)

The original keeps Shorty's encounters in the byte of the link, so the count wraps at 256. Two scenarios of
`tests/shorty-link.test.mjs` (recorded from our own code in 0b106ef, not from the original) counted 255 and 256 times
by calling `playerEncounterTriggered` in a row, and are retired with the count: nothing in play can count that far.

Trace. The only writer that raises the count is `playerEncounterTriggered`, and the only caller of that test is
`Reactions.fire('always')` in `Actor.beforeFrame` (`rg playerEncounterTriggered src`: the `watchForPlayer` reaction and
nothing else). The test raises the count only when it returns `near`, true, and a true test fires the reaction and removes it
in the same call (`Reactions.fire`). The reaction's response, `playerEncounter`, replaces the script in the same
`advanceAnimation` (`beforeFrame` replaces, `advance` ticks it to its first pause), and its first statement is
`forgetEncounter()` unless a timeout event is pending (`hasTimeoutEvent`); a pending timeout makes the test return true before it
counts (`playerEncounterTriggered` returns at its first line), and `timedOut` is set only by the stage's timer step and by the
street script, both before the actors' pass of the update. Shorty has no `'interruptible'` reaction that could replace the
response in between, the one `'always'` slot holds either the encounter watch or the screen-edge exit, and an immediate request
or the lock of a launch (`actionLockTicks`) skip `beforeFrame` altogether, so the test is not asked then. Every path that
starts the reaction therefore clears the count at once; the count is a slot number (at most 4) plus one when it is cleared, and
never reaches 256. A yes or no holds everything the readers use (`forgetEncounter` only asks whether it is at least 1).
Every other scenario of the file stays word for word and passes.

For the files before `e285e110`, use `git show 70d1d106` for Shorty’s behavior and `git show ebd0c9f5` for its test.

## The camera column's wrap at 256 (#939)

Removed from `src/game/world/street-camera.ts` (`hasPassedColumn`: `worldColumn % 256 > landmark`) and from `src/game/rendering/scene/frame.ts` (`followCameraScroll`: `worldColumn % 256`): the camera column is a plain number.

The original held the column in one byte (tag `dos-verification-v1`, `docs/globals.md`: `g_0000_7564` `background.worldColumn`, size 1), so it would wrap at 256. The wrap is unreachable on the shipped streets, by calculation:

1. The column starts at the street's entry column (0 to 154) and `advance` adds at most one per update.
2. `holdAtStreetEnd` (`background.ts`; called at the top of each stage frame and in the entry prefill loop, before the camera advances) sets the gate to `background-held` once the column is at or past the street's end column, and nothing releases the gate for the rest of the street (`encounter.ts` releases it only for a paused encounter, and the next frame holds it again).
3. So the highest column a street reaches is its end column:

| Street (picture)        | End column | Last checkpoint's end column |
| ----------------------- | ---------- | ---------------------------- |
| 1, 6 (grey stoops)      | 116        |                              |
| 2, 7 (brick rowhouses)  | 148        |                              |
| 3, 8 (park fence)       | 174        |                              |
| 4, 9 (brick shopfronts) | 236        |                              |
| 5, 10 (poster walls)    | 233        | 223                          |

The highest is 236, below 256, so `% 256` never changed a value. Keeping it would break the first street longer than 255 columns (a landmark at column 20 would count as not yet passed once the column reached 276). `tests/street-camera-columns.test.mjs` walks the camera over 300 columns and checks that landmarks pass in order and stay passed. One recorded pin drives columns past 255: the `wrapped-world` scenarios of `tests/encounter-schedules.test.mjs` set the column plus 256. Its adapter (`tests/adapters/street-fixture.mjs`) gives the game the column without the 256 and keeps the byte's form (column plus 256) for the recorded digest.

The highest is 236, below 256, so `% 256` never changed a value. Keeping it would break the first street longer than 255 columns (a landmark at column 20 would count as not yet passed once the column reached 276). `tests/street-camera-columns.test.mjs` walks the camera over 300 columns and checks that landmarks pass in order and stay passed. The `encounter-schedules` pin (its wrapped-world case) does drive the column past 255; its adapter gives the game the wrapped column and keeps the byte's form for its digest (work/next-o 8e70b8c).

Restore with `git show <the commit before this one>:src/game/world/street-camera.ts` (and `src/game/rendering/scene/frame.ts`).

## `motionHeading` and `motionRate` are one signed `motionSpeed`; the wrap of a frame's distance goes

The original kept a heading flag and an unsigned rate. Writers of the pair: a speed frame (`presentFrame`: rate from the frame,
heading the actor's direction), every selection (`startSelection`: rate 0, heading right), the pool reset (the same), a launch
(copies both), the street-edge turn and `setFacing` (heading only), `copyLinkedMovementFacing` (heading only),
`stopEntityHorizontalMotion` (rate 0 only). Readers: the horizontal step (`advanceHorizontalPosition`, the only one that reads the
heading) and the launch copy. The heading only ever matters while the rate is above 0 (a displacement of 0 has no side), and every
write that makes the rate non-zero writes the heading with it, so one signed speed carries both: a heading write turns the speed
to that side (`abs(speed) * heading`), a speed frame sets `speed * direction`. No table frame has a negative speed
(`rg "speed: -" src` finds none), so `abs` loses nothing. What a stopped actor's heading was is not kept in `src`; nothing reads it. The geometry pin does record it (an edge turn of a stopped
actor flips it), so `tests/adapters/recorded/recorded-entity.mjs` rebuilds `movingLeft` and `motionRate` and `trackStoppedHeading`
keeps the heading of a stopped actor on the test side.

The wrap: the displacement of a frame was taken modulo half the world (256 units). Scan of every frame with a motion in the move
tables (the script that walked every export of `dist/game` for frames with a hold and a motion was run once; it is in commit ea40459, `git show ea40459:tools/proofs/motion-scan.mjs`, and was removed after: nothing in `npm test` ran it and its result is here): 47 frames; the largest
speed times hold is 45 (the transformed hit's first spin, speed 45, hold 1), then 27, 24 (the bruiser's charge, 6 times 4), 24, 21,
21, 18. `presentFrame` takes only table frames, and `frameDuration` is only ever set from a frame's hold (`actor.ts`), so the
modulo never changed a displacement. Restore by `git show <the commit before>:src/game/entities/motion.ts`.

## The checkpoint's time penalty belongs to the restart point; the table's fourth entry and its wrap go (#939)

Removed from `GameParameters.stage` (`checkpointTimePenaltySeconds: [0, 30, 40, 60]`) and from `PlayerSession.initializeStageTimerDigits` (`requiredAt(penalties, checkpoint % penalties.length)`): each restart point of a street states its own `timePenaltySeconds` in its scenery (0, 30, 40 in the shipped streets) and the timer reads the active player's restart point; a checkpoint the street does not list throws a `RangeError`.

What the original does: at the tag (`dos-verification-v1`, `src/game/session/players.ts`) the time was cut by `DIFFICULTY_TIME_PENALTIES_TENS[difficulty & 3]` with the table `[0, 3, 4, 6]` tens of seconds, where `difficulty` is what the game calls the checkpoint. A fourth restart point (checkpoint 3) would take 60 seconds and a fifth wrap to 0. Neither exists: no street has a fourth restart point, so the original's behavior there is never observed and the 60 was dead data.

Writer trace of the checkpoint (`active.checkpoint`; `difficulty` at the tag, same writers: `components.ts:200`, `level.ts:86`, `hud.ts:278`, `players.ts:262`):

1. A new player record starts at 0 (`players.ts` `checkpoint: 0`).
2. A new session sets every player's record to 0 (`PlayerSession.resetForNewSession`).
3. `initializePlayerSessionState` (`hud.ts`) sets every player's to 0 at the start of a game and of the attract demo.
4. `Encounter.advanceCheckpoint` adds 1 (called from a street's script: `advanceCheckpoint()` and `resumeAtNextCheckpoint()`).
5. Leaving a stage cleared sets the active player's to 0 (`PlayerSession.stageCleared`, once the clear delay has run down).
   Nothing else writes it. A death restarts the street at the same checkpoint (no write); a player change only switches which record is active, so each player's checkpoint is his own: a player who cleared a street starts the next at 0, whatever the other player did.

Bounds: the five scenery objects list one to three restart points (`src/scenarios/sceneries.ts`), `StageDirector.startEncounter` throws past the list, and `advanceCheckpoint` is called once per further restart point of a street's script, so the checkpoint is at most 2. The tape trace over all 88 recordings (both profiles): the checkpoint at a stage timer start was 0 (118 times), 1 (16), 2 (28), never 3; after an advance 1 (32) and 2 (18). A street a future author writes with more restart points names a name for each (`STREET_CHECKPOINTS`, which has three) and gives each its penalty; a start past the list is an error, never another restart point's penalty.

The stage-clock pins (`session-rules`, `ui-residue`) set checkpoints 0 to 7 on every street and recorded the table's values, so the one writer of those inputs, their captures, built the game from `tests/adapters/recorded/recorded-restart-points.mjs` (the original streets with eight restart points whose penalties are the table by order and wrap) until the pins became the game's own baselines, which read each shipped street's own restart points; that adapter is gone with them. `tests/street-configuration.test.mjs` checks the penalties of every shipped street against 0, 30 and 40 by order and that a checkpoint past the list throws. Restore with `git show <the commit before>:src/game/session/players.ts` and `src/game/parameters.ts`.

## A new encounter starts scrolling: the scroll gate is not carried over from the last one (#939)

Removed from `StageDirector.startEncounter` (`this.encounter.scrollGate` passed to `StreetRegistry.create`), from `StreetRegistry.create` and from the `Encounter` constructor (a `scrollGate` parameter): a new encounter's state is `{ unavailableSpawn: 'retry', scrollGate: 'scrolling', finished: false }`. The director still keeps the finished encounter's state while no encounter runs (`dormantEncounter`; the camera and `heldAtEnd` read it after the street ended), so that stays.

Every way an encounter begins: `StageDirector.startEncounter` is called from `startActiveStreet`, whose only caller in `src` is `StagePlay.resetStageState` in `enterStage`. `enterStage` is the one entry to a stage: the first street of a game, the restart after a death (the same street and checkpoint again), the next street after a clear, the second player's turn and the attract demo (the demo runs the same `StagePlay` in attract mode). The tests' harnesses call `startActiveStreet` and `startEncounter` on a fresh game. What the carried gate could be at that moment: the last encounter's final gate, or the dormant `scrolling` after a session reset. Nothing reads the gate between the encounter's construction and the next write: `resetStageState` goes on to the entity pool, the colours and the definition, and `setUpStageScene` sets `background-held` as its first statement, then `loadSceneResourceAndResetViewport` (`rendering/scene/setup.ts`) sets `scrolling`; only later does the camera (`background.ts`) and the encounter script read it. So the carried value never reached a read.

Tape trace over all 88 recordings (both profiles, `trace-all.json`, 162 encounter starts): the gate handed over was `scrolling` with `finished` false 124 times and `scrolling` with `finished` true 38 times (the finished flag was never carried: `Encounter` always began unfinished), and the new encounter held `scrolling` and unfinished in all 162. A death restart is among them (clear-9's idle death restarts at checkpoint 2). At the tag the same path was `stage.ts` `initializeLevel` passing `this.encounter.scrollGate` to `createLevel` (`dos-verification-v1:src/game/world/stage.ts:40`).

Pins and tests: `streets`, `street-one`, `streets-game`, `synthetic-street`, `encounter-schedules`, `street-composition`, `reset-order`, `session-lifecycle`, `session-rules`, `actor-play`, `props-play` and `street-landmarks` pass unchanged (345 tests). Restore with `git show <the commit before>:src/game/world/stage.ts`, `src/game/streets/registry.ts` and `src/game/streets/encounter.ts`.

## The entity pool is built in its session-start state; its reset goes (#1037)

Removed: `EntityPool.resetForNewSession` (it set role, health, direction, horizontal delta, action mode, x, y, facing, ground row, artwork, floor-line flag, fraction, projected x, seen pose, motion updates and speed of the five records to the values the pool's literal already states, then the player slot and the moved-since-picture flag), the call in `ActorRoster.resetForNewSession` (which now only clears the actors), and the two test-adapter hooks on it (`recorded-interaction.mjs`, `recorded-height.mjs`: their shadow state starts at 0 and the height table holds no entry for a new record). The records start as the `items` literal.

Writers: `resetSessionWorkspace` is the one caller, from `Controller.prepareSessionScreen`, once per controller, right after `prepareStageBackdrop` (which frees the five slots: role and artwork undefined). The game builds a new `GameComponents` per page; no path resets a pool twice. Trace (a hook on the method, 106 resets over `session-lifecycle`, `name-entry`, `session-rules`, `title-menu`, `attract-demo`, `streets-game`): before the reset the five records differ from a new pool's in role and artwork alone; after it, in no field. A second hook (accessors on role and artwork of every record, 104 pools of the same files) found no read of either from the pool's construction to the reset, or from the reset to the stage's first `free` — so the freed state and the restored one never reached a reader. The original: `resetEntityPool` (`0000:27d0`) clears the roles and the player slot; no routine writes the other cells between the program's start and the first stage.

Tests: `tests/entity-pool.test.mjs` says what the reset guaranteed: a new game holds, field by field, the pool as the reset left it, recorded from 556056e before this change (`tests/fixtures/entity-pool-start.json`; it passes on 556056e too). The `session-residue` workspace-reset pin held the reset's effect on the records under the keys `entities` and `slots`; both keys went with the routine (fixture keys computed from our own TypeScript, pinned in `e9610fd`; the diff of `session-residue.json` is eight deleted lines, no other key changed). Restore with `git show <the commit before>:src/game/entities/pool.ts`, `src/game/actors/registry.ts` and `src/game/session/reset.ts`.

## The artwork before a transformation is carried by the transformation, not the record (#1037)

Removed in 2e28cc09: `Entity.untransformedArtwork`, `replaceAsset('untransformed')` and `COMBAT_MOVES.restoreTransformedAsset.restoreVariant`; `transformedHitReaction` hands the artwork it held (`heldBefore`) to `enterFightCloud`, `leaveTransformedHit` and `restoreTransformedAsset`. The original wrote that cell only in the transformation's move and read it only in its restore. The recorded form omits it (`recorded-entity.mjs`, REMOVED_FIELDS); two keys of the pins were deleted and the hash chains of `geometry.json` and `yield-sequences-detailed.json` re-recorded from d367fb7 before the change.

## Shorty's encounter count belongs to Shorty, not the record; the floor-line flag stays (#1037)

Moved in a8a80d92: `Entity.hadEncounter` is `ShortyBaseActor.hadEncounter` (writers `linkedTo` and `playerEncounterTriggered`, reader `forgetEncounter`; the actor lives as long as its occupant). `onFloorRow` stays on the record: computed at its readers it differs in the freed player slot, which keeps its last standing (10 sightings in the replays, all slot 0).

## The players' session reset: a game is built in its first state (#1038)

Removed: `PlayerSession.resetForNewSession` (and its call in `Match.resetForNewSession`, the `purse` member of `PlayerSessionContext`). It set the demo's mode, the ordinal, the saved player count, the stage clock cells, `furthestStreetId`, the menu idle polls and the demo polls to zero, every player's street, passed stage, completion, lives, score and checkpoint, the other player's stage number, and the purse counters. Commit: 9b15f57.

Callers: `Match.resetForNewSession`, from `resetSessionWorkspace`, whose only caller in `src` is `BadstrGame.prepareSessionScreen`, which `runSessionLoop` calls once before its loop. A page builds its `GameComponents` once and runs one controller, so the reset ran once, on the state the constructors had just built. Between games the loop runs `TitleMenu.run` and `GameHud.initializePlayerSessionState`, which set every player field a game reads (lives, score, checkpoint, completion; street, passed stage, completion and stage number for both players) before any reader.

What each cell held when built, compared with what the reset set: `tests/fresh-session.test.mjs` against `tests/fixtures/fresh-session.json`, recorded on 556056e from a built game and from a game made dirty in every field and then reset. They agree in every field but one: the live player's stage number, 37 after the reset and 0 when built. Its readers: `SceneSetup.updateStageNumberPanels` and `prepareStageStartMessage`, called at a stage's start, after `TitleMenu.run` has run `selectStartingStage` for both players; the demo does not draw the card (`mode` is attract).

The original has no such routine either: its game start (0d06 in the tag's `program.json`) writes the ordinal cell [759c] and each game's cells, and the startup (0526) the player count [759d]; nothing writes them "for a new session". Pins retired with the routine, from our own TypeScript (recorded in e9610fd and 53edae7 on 2026-12-13, before the retyping of the session, not from DOS): the `active`, `alternate` and `session` keys of `workspaceReset` in `session-residue.json` and the section `resetToMenu` of `session-rules.json`. The other keys are unchanged (the diff deletes lines; the one added line is the comma-less `]` before the removed section). Restore by `git show 9b15f57~1:src/game/session/players.ts`.

## The player stands in the first slot: `playerEntitySlot` goes (#1037)

Removed: `EntityPool.playerEntitySlot` (the original's cell `g_0000_7577`); `EntityPool.player` is the record of `PLAYER_SLOT` (0), and every comparison with the number reads "is this the player" (`entity === pool.player`). The pool's walks over the enemies skip that record.

Writers of the cell in the original (`decompiled/catalogue.json` of the tag): two. `0000:2812` (in `resetEntityPool`, `0000:27d0`) writes 0; `0000:2876` (in the descriptor initialiser `0000:2819`) writes the spawned slot, only for the player's role. Its readers (14 sites) compare a slot with it or fetch the player's record. TypeScript: the one spawn of the player's role is `SpawnPreset.Player`, started by `Encounter.spawnPlayer` as the first act of a stage, after the stage's `resetEntityPool` has freed every slot, into the first free slot of the pool, which is the first (the search takes the lowest slot free: `findSpawnEntity`, once `checkSpawnCapacityAndFindSlot`). A hook on `spawn` over the session, name-entry, title, attract, streets and lifecycle tests saw 56 player spawns: every one into slot 0, with the pool empty before it.

Between the player's death and the restart another actor can stand in the first slot: level 10's final encounter (street-ten) spawns its biker there after the player has died (input-only tapes "level 10, checkpoint 0: lost life after the checkpoint", recorded on DOS). The original's cell stayed 0 then too (its writers run only on a player spawn and on the pool clear), so `entities.player` names the same record then as the cell did. The readers of `entities.player` in that moment read health, position, direction or facing; the only one that needs a kind is the stage loop's death test (`stage-play.ts`), which tests the role first. The spawn refuses the player in any other slot (a `RangeError`); it does not refuse other actors in the first.

What did feed another slot: the `entity-residue` and `geometry` captures (a random player slot 0 to 4), the `asset-allocation` spawn sweep (the player's preset into the third slot) and one unit test (`native-programs`, slot 1). All are our own recordings, not DOS ones. They now put the player first (the random draw stays, so every other fed value is as recorded), and the digests that saw another slot were re-recorded from the code before this change in their own commits: `entity-residue.json` rules `timeouts` and `counts` and `geometry.json` chains (e3119cd3, from d54814e1), `asset-allocation.json` `counts.spawn` and `hashes.spawn` with the player's preset left out of the sweep (from e3119cd3). The recorded form still presents `playerEntitySlot` (0) and `currentEntitySlot` (0) so the pools' recordings need no change. Restore with `git show <the commit before>:src/game/entities/pool.ts` and the files that read the cell (`git grep -n playerEntitySlot <the commit before>`).

## The owners' session reset goes: a built game holds the state it left (#1061)

Removed: `resetSessionWorkspace` (`src/game/session/reset.ts`, whole file) and the `resetForNewSession` of the seven owners it called: `ActorRoster` (it only cleared the actors), `ActorCast` (player jump momentum 0), `GameInput` (device keyboard, no demo move, no buttons; with `resetDemoControls`), `Match` and `GameHud` (the opponent panel's slot, previous slot and frame), `Camera` (`resetViewport(0)`, no follow request), `SceneRenderer` (colours 0 and the hit response; with `HitResponse.reset`) and `StageDirector` (a dormant, scrolling, unfinished encounter). Commit: the one that carries this entry.

Callers: `BadstrGame.prepareSessionScreen`, once, right after `prepareStageBackdrop`, on the state the constructors had just built (the entity pool's own part went with #1037, above; the players' with #1038). At the tag (`dos-verification-v1`) `src` has neither the owners' methods nor the function: they are our own organisation after the tag (reset.ts came in dbbf76fb on 2026-12-15), not a DOS routine, so there is no original routine to name; the original's data segment is loaded with its starting values.

Trace: a probe over the built game (4,436 fields, deep, before and after the reset call, `tests/fresh-workspace.test.mjs` keeps the part the resets touched, 370 values) found the reset change exactly two values: `Camera.phaseUnits` (7 after `prepareStageBackdrop`, 0 after the reset) and `SceneRenderer.backgroundColor` (6, then 0). Both are written again, before any reader, by the statement that follows the reset in `prepareSessionScreen`: `SceneSetup.initializeSceneResourceAndHudTemplate` runs `loadSceneResourceAndResetViewport(SCENE_BACKGROUND_COLOR)`, which calls `camera.resetViewport()` (phase 7) and sets `renderer.backgroundColor`. The only statement between is `resetSceneRendererState` (the prop's doubled lines). Readers of the two: the camera's phase in its scrolling arithmetic (`street-camera.ts`), the renderer's colour in the frame's palette (`frame.ts`), none before the first frame. Every other field the resets set (input, jump momentum, opponent panel, stage gate, hit response, foreground colours, the roster) equals the built value.

Pins and tests: `tests/fresh-workspace.test.mjs` holds a newly built game to the state the resets left (`tests/fixtures/fresh-workspace.json`, recorded on c276d00a with the resets in place, before this change; it passes there too). Retired with the routine, from our own TypeScript (pinned in e9610fd on 2026-12-13, not from DOS): the key `workspaceReset` of `session-residue.json` (14 deleted lines; the one added line is the comma-less `]` before it) with its capture and helpers (`recorded-waits.mjs`, `setFireByte`), the test `reset-order` (its claim, that the resets run in any order, has no subject), the adapter hook on `GameInput.resetForNewSession` (a new input holds no fire byte). `actors.test` clears the roster itself, `attract-demo.test` shows that a new game draws its own demo move at once. Restore with `git show <the commit before>:src/game/session/reset.ts` and the owners' files (`git grep -n resetForNewSession <the commit before>`).

## A replacement asks for room "except for this one", not by taking its artwork away (#1063)

Removed: the temporary `actor.artwork = undefined` / put-back in `replaceEntityAssetVariant`. The artwork the actor asks to replace is hidden from the search by naming the actor (`selectAvailableAssetVariant(requested, replacing)` filters it out of the held list `placeVariant` reads). Writer/reader trace of the temporary state: between the two writes the only readers of `artwork` are `removeSpeechBubbleOverlapping` (the bubbles in use; `releaseEntityAssetStorage` throws on a record without artwork) and `placeVariant`. The second sees the same list as before. The first differs only when the actor replacing its artwork is itself a speech bubble (before: it throws "The slot holds no artwork"; now: it would free itself). A probe of a bubble whose timer ran out (the only route that could reach it) made 0 calls of the replacement, no recorded play does, and `replaceAsset` is called only by the transformation, the lift, the gorilla's leap and `restoreAssetAndRefresh` (never of the bubble; its death is a fixed recovery). `previousArtwork` is still written first, also when no room is found. Pinned by the asset-allocation "replace" section and the replays.

## A spawn answers with one word (#1063)

Removed: `SpawnResult.entity` (the slot asked for) and the pair `initialized` / `accepted`. Readers in `src`: `Encounter.spawnPlayer`, `Encounter.spawn` and `Actor.launch` read only `accepted`; nothing read `entity` (the caller passes the record) or `initialized` outside tests. The three pairs the function returned are the three words: 'spawned' (initialized, accepted), 'dropped' (accepted, nothing created: the slot already holds artwork, or the variant has a twin and both places are taken) and 'retry' (not accepted: no place and no twin; the script waits). "Initialized but not accepted" never occurred. The pins and the street fixture read the booleans through `tests/adapters/recorded/spawn-result.mjs`.

## Footprints, twins and tile cells: the street has room for two (#1086)

Removed: `src/game/entities/artwork-rules.ts` (whole file): `ArtworkVariant` and its ten footprints (halves left and right, parts upper and lower), the twin of a variant, `artworkCells`, `artworkRegionsOverlap`, `MAX_SHARED_ASSET_OWNERS` (now `MAX_ROOM_HOLDERS`), and the entity fields `artwork` / `previousArtwork` (now `standing` / `previousStanding`). In their place `src/game/entities/street-room.ts` has the sizes, the two places and `StreetRoom`, which answers whether there is room for a size and where. The renderer's owner cells for the glyph-255 edge mask are not removed here.

Trace: `tests/street-room-rule.test.mjs` enumerates every set of holders a play can reach (3,686 over the five slots) against every request and holds the rule in sizes and places to the answer the footprints gave: 0 differences (the swaps too). No TypeScript writer and no original callback or table entry selected a variant that the sizes do not name, apart from the two the earlier entry above removed (the lower band and the three columns), which `tests/adapters/recorded/recorded-variants.mjs` still builds as test-only sizes so the pins that sweep the ten recorded numbers keep running through the game's room. A refused spawn is dropped for an ordinary or tall size and waits for the others; the recordings show 36 dropped spawns, every one while the biker held the street (28 ordinary, 8 tall).

Pins: the recorded numbers 0 to 9 and 255 of the fixtures are mapped to and from sizes and places by the adapters (`recorded-variants.mjs`, `recorded-entity.mjs`, `legacy-names.mjs`, the yield and lifecycle traces for `replaceAsset`, now `changeSize`); no fixture was touched. Restore with `git show <the commit before>:src/game/entities/artwork-rules.ts`. Commit: the one that carries this entry.

## Wraps the data cannot reach are plain arithmetic (#1113)

Removed: `wrapPage` and `asSigned` at five places, and `asSigned` itself (`wrapStep` holds its one line). Writers and readers, from the data of the shipped game (pose anchors 24 to 96, artwork widths 48 and 96, thrown offsets 0 to 48, enemy reach 54 to 64, hurt floors and ceilings 0 to 254):

- `Actor.launch`, left-facing offset: `width - xOffset - width2` lies between -96 and 96, and `wrapPage` then `asSigned` is the identity on -128 to 127, so the pair is the sum. Facing right the offset is 0 to 48.
- `isPlayerWithinMarginalReach`: `enemyReach + 16` is at most 80.
- `overlapsEntityInteractionVertically`: the hurt floor and ceiling of every pose are checked where the sheet is built (`poseSheet` refuses one outside 0 to 255, naming the pose), so the wraps of the two cannot change them.
- `snapshotEntityGeometryAndFacing`: `onFloorRow` is set only for the player standing on the floor row (236), so the ground row is 227.
- `lowerForKick` / `raiseAfterKick`: a jump kick starts on the floor row (every move ends there), the launch lifts the player 44 rows to 192, the window is 224 and the way back 192.

The inline modulo of `scrollActorsLeft` is `wrapPage` now: both give the same value for a scroll under 256 units. The probe over every gameplay and camera replay (both profiles) saw none of these wraps change a value; pins and tapes are unchanged except that `geometry.json` holds an actor on the floor line on the floor row (its chains re-recorded from the code before the change, the commit before this one).

Kept although the shipped poses never reach it: `measureFarAnchor` wraps its anchor, because the pose that is no pose (the original's frame FF, `UNINITIALIZED_POSE_GEOMETRY`, used while an entity's artwork changes) has anchor 384, which reads as 128; the probe's first reading said 96 at most and the pin (which draws that frame) showed it wrong.

## The engine earns the restart points; a street's script no longer calls for them (#1280)

Removed: `Encounter.advanceCheckpoint` and `Encounter.resumeAtNextCheckpoint` (and the two names in `EncounterScene`); the ten street scripts called one or the other as the last statement of every stretch but the last (sixteen calls, one fewer than the stretches of each street: two in streets 3, 4, 5, 8, 9 and 10, one in streets 1, 2, 6 and 7, checked before the change). Now `Encounter.execute` adds 1 to the active player's checkpoint when a stretch that is not the last ends, in the same update as before (the next stretch continues in that update), so a script cannot call it once too often or not at all. `resumeAtNextCheckpoint` also released the scroll gate: the scripts now call `resumeScrolling()` there. Trace of the writers of `active.checkpoint` (item 4 above is the only one that changed). Restore with `git show <the commit before>:src/game/streets/encounter.ts` and the street files.

## The vertical phase of a thrown piece is the piece's own (#1226)

Removed: `EffectShared.verticalPhase` (the byte at 0x5a73 of the original's data, which the pool held as `verticalPhase`). Writers and readers, from the original and from `src`:

- Original, over every instruction of the disassembly (`decompiled/program.json` at `dos-verification-v1`): exactly one write, `MOV [0x5a73],AL` in routine 5a67 (a random 0 to 3 from the bounded byte generator), and exactly one read, `MOV CL,byte ptr [0x5a73]` in routine 5a74 (adds the 5a8d table entry it selects to the entity's row and sets the motion phase to 20). No other operand names 0x5a72 to 0x5a74, so no word access or neighbour touches it.
- `src`: the writer is `EffectActor.chooseRandomHeightPhase` (the ball and the banana call it as they are thrown), the reader `applyRandomHeightOffsetAndResetMotionPhase` (the same two scripts); the piece now holds the value in a local and hands it to the reader.
- Two live pieces cannot read each other's: the pieces that call the pair (the basketball, the gorilla's banana) are thrown pieces, and no two of them are ever alive together, because the room for a piece holds one (`tests/effect-shared-values.test.mjs`: every pair of them answers `retry`). A piece reads only what it wrote itself, after it wrote it.

Pins: the last chosen phase stays recorded where the pins record the shared values (the yield and entity records, the fixtures, `compare-builds`): `tests/adapters/recorded/last-height-phase.mjs` notes it as it is chosen and the adapters read it from there. No fixture was edited.

## The jump momentum is a field of the player (#1226)

Removed: `PlayerShared` and `SharedByKind.player`, and `SceneSetup.resetStageAttackProgress` (the stage start's zeroing). Readers and writers in `src`: the jump (`selectJumpArc`, `hasShortJumpMomentum`, `hasUnsaturatedJumpMomentum`) reads and adds to it, the scheduler decays it once per update; all of them are the player actor's, and there is one player at a time. It is zero whenever a player actor begins, because the stage start frees every entity and a new actor is made at the spawn that follows (the street entries are the only `spawnPlayer` calls), so a value never passes from one player's turn or life to the next: the zeroing had nothing left to do. Only a player in play decays it: the shared value went on decaying after the player left, which nothing could read.

Pins: `tests/adapters/recorded/jump-momentum.mjs` hands the pins the field of the slot's actor (0 with none), lets that actor go on decaying it after the player is gone and zeroes it where the stage start cleared the entities, so every recorded value is the one the shared value held. No fixture was edited.

## #1113: where the game's wraps are reached

Moved here from compatibility.md, where it was a status section; it is provenance for the wraps that stay.

A wrap is kept where it changes what the player sees. A probe (the four helpers instrumented in a copy of the built game, the caller found by stack and source map) counted, over every gameplay and camera replay in both profiles (the study predates the one look), the calls whose result differed from the argument. The calls where the wrap changed the value, by place and what the player sees of it:

| Place                                                                               |                             Calls |                  Changed | What the player sees                                                                                    |
| ----------------------------------------------------------------------------------- | --------------------------------: | -----------------------: | ------------------------------------------------------------------------------------------------------- |
| `EntityMotion.scrollActorsLeft` (x)                                                 |                            22,496 |                      120 | an actor at the world's left end is carried to the right end by the scroll                              |
| `advanceHorizontalPosition`, pending step                                           |                             7,002 |                      114 | an actor stepping past the world's end comes out at the other end                                       |
| `advanceHorizontalPosition`, fixed-point motion                                     |                            94,270 |                    1,020 | an opponent that walks out of the street and round the ring reaches the far side                        |
| `keepPlayerInsideStreet`                                                            |                            28,898 |                      492 | the player starts at 460 and its first step brings it to the street's left edge                         |
| `snapshotEntityGeometryAndFacing` (turning)                                         |                             7,370 |                       10 | turning around at the world's end carries the actor across the seam                                     |
| `updateProjectedEntityPositions`                                                    |                           180,488 |                    1,154 | every picture is placed on the ring                                                                     |
| `horizontalExtent` (seam, anchor, near, far)                                        | 28,616 / 11,600 / 11,600 / 17,016 | 26,962 / 906 / 318 / 604 | a blow cannot land across the seam at 384                                                               |
| `mirrorShift`                                                                       |                             9,306 |                      348 | a mirrored actor's anchors lie on the other side of its picture (a negative offset is stored as a byte) |
| `overlapsEntityInteractionVertically` (reach top and bottom)                        |                        2,612 each |                   4 each | an attacker high on the page has its reach wrap to the page's bottom                                    |
| `isLeftOf`                                                                          |                             8,100 |                    8,074 | an actor leaving by the off-screen side is never seen to jump to the other                              |
| `Actor.face` (the linked bearing)                                                   |                               470 |                       26 | a bearing past the world's end aims at the other end                                                    |
| `Actor.strike`, `passesEntryLimit`, `alignLinkedAnchor` (the striker's anchor byte) |               1,316 / 2,648 / 742 |        244 / 1,480 / 250 | a blow struck from the second page lines its victim up by the place on the page                         |
| `alignLinkedAnchor` (pending step)                                                  |                               742 |                      336 | a correction past 127 world units becomes a step the other way                                          |
| `applyRandomHeightOffsetAndResetMotionPhase`                                        |                             1,334 |                       88 | the basketball that drops past the bottom row comes back at the top                                     |

Never changed in the same run, and plain arithmetic now (proofs in [removed-actor-routines.md](removed-actor-routines.md)): the thrown thing's left-facing offset, the reach margin, the hurt floor and ceiling, the player's ground row and the jump kick's rise. Left as wraps because the data allows them and the recordings never reach them: the row after a vertical step (98,452 calls), the thrown thing's x and y, the near and far edge of an edge-bound opponent, and the hurt edges, and the far anchor (the pose that is no pose has anchor 384, which reads as 128).

## The edge mask's tiles and owners (#1400)

Removed: `rendering/scene/edge-mask.ts` (`EdgeMaskTiles`, `artworkCellTile`) and the spots of `StreetRoom.holderOf` other than the prop's. The original drew the tile row below the status panel with glyph 255, whose eight rows held the tile numbers of artwork cells 0 to 3 and 10 to 13, in blue on the scene's blue: it was never visible. Readers in `src`: the tiles had none; of the holders only the prop's was read (`propPlace` in `compose.ts`), and #1417 removed that too: the prop's holder is the prop itself, and nothing moves between the update that noted it and the picture that read it, so a prop is placed from its own entity. The pins that recorded the eight records are played by `tests/pins/asset-allocation/owner-cells.mjs`; no fixture was edited.

## The colour behind a starting stage and the title as backdrop (#1418)

Removed: `colours.stageGround` (11) with the colour parameter of `beginScreen`, and the copy of the title picture into the backdrop in `BadstrGame.run`. `StagePlay.setUpStageScene` began an empty screen in that colour and entered the street before any frame was drawn, so nothing was ever painted in it: built with 12 in its place the game presents the same 37,704 pictures over the 44 tapes and the same 88,261 over 119 journeys. The title's copy was overwritten by the first menu frame before a street could show it.

Moved: `SceneRenderer`, `SceneFrames`, `composePicture` and `paintHud` (`rendering/scene/`) are the `Renderer` and its four layers; what the scene renderer held is now the layers' (`StreetScenery.entry`, `TextLayer.lines`, the sprites' origin correction) and `GameComponents.hudShown`. `tests/renderer-initial-state.test.mjs` went with the class whose starting fields it listed; its fixture was captured from our own earlier TypeScript, not from the original.

## The speech bubble's death

Removed: `SpeechBubbleActor.whenDead`, which rode in like the biker (`EffectActor.beginFixedRecovery`). The ride-in (`beginFixedRecovery`, `restartFacingRecovery`, `fallingRecovery` and their helpers) is now the biker's alone, in `src/units/enemies/biker.ts`, and `EffectActor` is gone. The bubble's poses stay as they are.

Our code, writer trace (`rg "loseStamina|\.health" src`): a health is written by the spawn (3 for a bubble), by the clock's drain and the heart (the player's slot only) and by `loseStamina`, which an actor calls on itself: the player's moves, the fighters' reactions (`payBlow`) and the biker. The bubble answers no impact and no signal and calls none of them, so its health stays 3 and `deathResponse` never runs. It also says that nothing interrupts it in its first step.

Original (tag `dos-verification-v1`): the trace of the health byte `75FD` under "The thrown objects' shared death, signal and timeout" above covers every writer. The 19 `subtractHealth` instructions are reachable only from sets 0, 1, 2, 5, 6, 7, 8, 12 and 14; the bubble's set is 13.

With it went the only case of two actors that share where they ride in and the facing they saved: the biker takes both places, so no second one is ever alive beside him (`tests/effect-shared-values.test.mjs`). No fixture was edited.

Restore with `git show 2808b8ae^:src/units/props/speech-bubble.ts` and `git show 2808b8ae^:src/units/effect.ts`.

## The player's answers to his own blows

Removed: the cases `Light`, `Stagger`, `Knockback`, `Forward`, `Upper`, `HeldStrike`, `Low` and `Transform` of `PlayerActor.impactResponse`. Each made the player do, as a "reaction", the move his own buttons choose (`inputSelection(attack + …)`). He now answers them as he answers `Airborne`: not at all.

Our code, writer trace (`rg "hit\(Impact" src`): what can strike the player states `Combination` (the blades, the banana, the arms, the basketball, the hands, the bite, the thug's outer strike, a thrown object), `Lift` (the karate roll), `Linked` (the bruiser's belly), `Knockdown` (the biker) and `Airborne` (the heart's pickup). The eight are stated only by the player's own hits, and `Reach.findStruck` never finds the striker himself. `requestImpact` has one caller, the strike (`src/combat/engine.ts`).

Original (tag `dos-verification-v1`): the table gives the eight commands (16 to 22 and 24) to hits 5 to 11 and 13 only, and an entity strikes with a hit only through script opcode 76 `link_selected_entity`. Walking the decoded scripts (`tools/verification/actors/action-programs.ts`, 1,417 steps: fall-through, branch and call targets, callback replacements) from every column of each set's own command table (`actor-profiles.json`), and the player's from the stage attacks too, the hits reached are: set 0, the player's, 1 to 11, 13 and 23; the other sets 14 to 24, 26 and 27; the three continuations 28. No other set reaches one of the eight. The commands an entity gives itself in the table are its own set's, so a command 16 to 24 on the player can come only from his own buttons.

Known limit, as for the thrown objects: a column past the end of a set's own table reads its neighbours. The byte 255 columns into the dribbler's set names script 18, which does strike with hit 11; nothing in the game gives him that command.

Reachable by a new enemy, and a change for one: a hit of its own that deals one of the eight used to make the player throw that punch or kick. The worked example did (`examples/stomper` dealt `Low`); it deals `Combination` now, which hurts and floors him. `tools/gates/compare-builds.mjs` injects impacts at random and no longer gives the player these eight. No fixture was edited.

Restore with `git show 85557b6d^:src/units/player/player.ts`.

## The buttons as the last poll found them (`GameInput.controls`)

Removed: `src/keyboard.ts` (`GameInput`, `GameKeyboard`) and `src/actors/controls.ts` (`ButtonSet`). `GameInput` held the buttons twice: `heldButtons`, which the keys changed at once, and `controls`, the copy its `poll` took. The keyboard (`src/keyboard/`) now holds the buttons once, as a `Set<Button>`, and gives a copy to whoever asks. Commit: the one that carries this entry.

Writer trace (ours, at 0480d51c): only `GameInput.poll` wrote `controls`. Its callers were `Game.readFire` and the actors' `controls.readButtons`, and both used the value it returned. `pollKey` did not write it.

Reader trace: one place read the copy itself, `HighScoreScreen.showTable`, which left the table at once when a score had ranked and `controls.attack` was set. No actor moves on that screen, so its last poll is a `readFire` there. `run` waits until `readFire` finds attack released before the name is asked for, and `takeName` ends at the first `readFire` that finds it held. The copy therefore held attack exactly when fire ended the name. That is now the rule: `takeName` says whether fire ended it, and `run` then leaves the table too. Enter ends the name as a typed key before the game looks at it as fire, so the table stays up for at least a frame.

Tests: `tests/high-score-exit.test.mjs` holds both endings, and the journey `name entry: ended by fire` of `tools/gates/compare-journeys.mjs` presents the same pictures as the build before. The capture of `tests/pins/hud-panel/` had scripted `readFire` beside a real `GameInput` that no key reached, a state no game has. It now ends a ranked name with Enter; its fixture is unchanged.

Restore with `git show 0480d51c:src/keyboard.ts` and `git show 0480d51c:src/actors/controls.ts`.

## The player's knockdown hit (`InteractionId.Knockdown`, recorded hit 0)

Removed from `src/units/player/player.ts` when the table of hits went and each hit moved to the action or unit that strikes with it: the player's hit that delivers an `Impact.Knockdown` (height 56, near 48, far 88, no damage). No action of the game strikes with it, so there is no class for it to stand on.

Writers traced:

1. **TypeScript.** At the parent commit `rg "InteractionId.Knockdown" src` finds its definition only; no action under `src/units/player/actions/` and no other unit names it. Its last requesters were the two punches removed with the entry "Player moves kept only for research" above, whose trace shows that no input, table or script of the original selects them.
2. **`Impact.Knockdown` stays:** the biker's ride delivers it.

The definition lives on in `tests/adapters/shipped-hits.mjs` (`UNPLAYED_KNOCKDOWN`), so the recorded numbering and the geometry pin keep their entries.

Restore with `git show <parent of the commit adding this entry>:src/units/player/player.ts`.

## The inner voice of the sounds

Removed from `src/sounds/` (Alex, 2026-12-18): the second of the three voices the original wrote for a sound, in 18 of the game's sounds and in the unrequested cue `unused-rising-slide`, with the helpers only it used (`PULSE`, `bassPulse` and `bassAnswer` of the street theme, `REPEATS` of the knockdown). `Track` now takes one voice or two, and the mixer in `src/audio/mixer.ts` hears both.

Reader trace (ours, at 930c3a68):

1. **The speaker.** `Mixer.next` read the channels of index 0 and 2 only; nothing else passes a pitch to the `SoundOutput`. The original's mixer did the same (`tests/audio-cues/README.md`: "Voice 1 still sequences, but only 0 and 2 feed the PC speaker mixer").
2. **The length of a sound.** A sound ends when all its voices have ended, so an inner voice longer than the others would have kept it playing. In no sound was it the longest (in steps, first/inner/last: knockdown 89/86/112, knee drive 39/25/25, thug's outer strike 0/20/24, granny's projectile 58/56; the theme never ends).
3. **Nothing else.** No game rule reads a voice: the game knows which sound plays, its priority and its reason.

Proof that nothing heard changed: 4,000 seeded scripts of plays, stops, switches and ticks (7,900,000 ticks) ask the speaker for the same on 930c3a68 and on the commit that carries this entry, and `tests/replays/baseline.json` is unchanged.

The voices live on in `tests/audio-cues/inner-voices.mjs`, by the recorded name of their cue, where the catalog and the note hashes of `tests/extracted-data.test.mjs` still check them. To restore one, put it back as the second of three voices and let `Track` and the mixer take three again: `git show 930c3a68:src/audio/synthesizer.ts`, `git show 930c3a68:src/audio/track.ts` and `git show 930c3a68:src/sounds/<sound>.ts`.

## Game-owned keyboard

At `5fef48ea`, `Game` was the only caller of `KeyReader.takeLast` and `KeyReader.attackHeld`. Their logic now lives in `Game.pollKey` and `Game.readFire`. The timer still runs before the queue drains, and each hotkey still takes effect before the loop checks for a stop.

The page and the test host constructed `BrowserKeyboard` for `GameEnvironment.keyboard`. The page forwarded key presses, releases and focus loss, and replays supplied the same events. Each game now constructs that keyboard in `src/game/keyboard.ts`. Only the test adapters `useMode` and `holdButtons` supplied `NO_KEYS` for a missing keyboard. A new keyboard starts empty, so neither adapter needs that fallback. The demo still supplies its own held buttons. These changes move input handling and leave every gameplay routine in place.

The earlier code is in `5fef48ea:src/game/key-reader.ts`, `5fef48ea:src/keyboard/` and `5fef48ea:src/testing/no-keys.ts`.

## Combat target selection and reach

At `d547e0a3`, only `CombatEngine.strike` called `Reach.findStruck`, and only that search called `Reach.acceptsImpact`. The search and interruption checks now live in `CombatEngine.findStruck`. `Slots.enemies()` walks the same occupied slots from highest to lowest, excluding the player. Enemy strikes still check the player's interruption state and reach directly. The HUD still receives the chosen opponent before the victim reacts, and the reaction still precedes partner assignment.

The reach calculations now take the same `Slot.seen` snapshots as functions in `src/combat/reach.ts`. The tests and geometry capture call those functions directly. The hit constructor moved to `src/combat/index.ts`. No move or reaction was removed. The previous implementations are in `d547e0a3:src/combat/` and the original wiring is in `d547e0a3:src/game/game.ts`.

## Unit-owned hit handling

At `fcc87bf4`, `Game` constructed the only `CombatEngine`. Its only entry points were `Unit.strike` and `Unit.broadcast`. Only its target search called `UnitEngine.reactsToImpact`, which checked for an answer to the impact. That check now lives in `Unit.acceptsHit`. The player's place still accepts an interruptible contact without a reaction, which lets the flying heart register a pickup. The slot determines the side because another unit can occupy the player's place after a death.

The roster still walks occupied slots from highest to lowest. `Unit.canStrike` selects the opposing side and `Unit.reaches` tests the displayed geometry. `Unit.receiveHit` reports contact to the game, calls `whenStruck`, saves direction and anchor, requests the reaction and records the hit. Only then does the attacker link the target. A listener still receives a signal before taking its sender as partner.

No attack or reaction was removed. The previous dispatch and geometry are in `fcc87bf4:src/combat/`, and the earlier unit hooks and wiring are in `fcc87bf4:src/units/` and `fcc87bf4:src/game/game.ts`.

## Unit strikes and broadcasts

At `068f99ef`, only `Unit.strike` and `Unit.broadcast` imported the two functions in `src/combat/index.ts` at runtime. The only other importer was `tests/combat.test.mjs`. Both loops now run directly in those unit methods, and `tests/unit-alone.test.mjs` exercises them there. No move, signal or reaction changed.

## Game setup and timing

At `517ce0d7`, only `src/game/game.ts` constructed `SessionMaker` and `SoundTimer`. The menu and lobby still use `Game.newGame` and `Game.newDemo`. These methods now create sessions directly with the same extra-life callback and shared demo player. The lobby starts sound after the splash. The browser timer, frame loop and key polls still service it through `Game.serviceSoundTimer`. Starting sets the last tick to the current tick, so no writer needs to count ticks before startup or after `Game.stop`.

Only the constructor used `Game.withSession`. The HUD reads `Game.session` directly and the director shares one live session getter with its encounters. No unit read the injected session. The roster receives its declared `UnitContext` directly. The shared keys moved from `src/game/keys.ts` to `src/game/index.ts`. All game moves and input bindings remain in place.

## Frame pacing

At `4b78b0c4`, only `Game` constructed `FramePacer`. Only `Game.waitTick` and the pacer itself called its tick wait. Only `Game.renderFrame` called its frame wait. Both waits and the next-frame tick now live in `src/game/game.ts`. The first frame remains due at tick one and the catch-up limit still comes from `GameParameters.clock.maxFramesBehind`.

## Host shutdown

At `4b78b0c4`, `Game.pollKey` and `Game.renderFrame` were the only places that threw `GameExit`. Only `BrowserGame.start` caught it, and the DOM keyboard test checked the throw. Ctrl+X and session cleanup still call `Game.stop`. The active menu, frame or input wait now returns normally and `Game.run` checks the stop request before starting another session. The browser still releases resources in `finally`. No gameplay action selected the exception.

## Game and keyboard factories

At `d5f65cd5`, the page constructed the game and only the game constructed its keyboard in production. The page and replay drivers supplied key events. The game consumed queued presses and the player orders read held buttons. Tests can read the queue length through `pendingCount`. The browser tests now exercise the loop through the host clock and presenter, and the replay adapter observes session changes on the game under test. Comparison tools still accept the constructors from older builds. No original action or callback selected either constructor. Input order, session resets and the frame and sound waits remain in place.

## Still pictures and frame deadlines

At `9d74360d`, only `Lobby.open` called its private `showPicture` for the splash and title. Those holds, frame pacing and the silent shake were the only production callers of `Game.waitTick`. The game now presents and holds still pictures on the host clock. The lobby chooses their order, duration and music. The frame wait uses the tick it checked, so a deadline reached just before waiting is already satisfied. Only the game requests these waits. No unit or encounter callback selected them.

## Composing a frame

At `3bd0e8f7`, the game was the only production caller of `new Compositor`. Only its `compose` method constructed `LayerSurface`. Layers use the three `Surface` methods and keep no reference to the class. The compositor factory now owns the surface and reads each layer's current frame and view at composition time. The game's layer order and the unit layer's pose bookkeeping are unchanged.

`StreetScenery.draw` drew the panorama twice at the same origin whenever the camera was level. Its second pass is needed only when a shake exposes a strip. The repeated scenery starts at column 230 and cannot intersect a view whose right edge ends there or earlier. The extra draws now run only for those two cases. No script or callback selects these draws.

## Canvas presentation

At `686aafdc`, only `BrowserGame` constructed `BrowserPresenter`. Only the presenter and viewport tests called `fitViewport`, which now lives beside `browserRenderer()`. Only the presenter, picture tests and the Node browser replay used `decodePicture`. The build already supplies RGBA pixels. The presenter now views them through `rgbaBytes` and refreshes the Canvas image when the source or either dimension changes. Only the replay retained those bytes across frames, so it takes an explicit copy. CSS controls display scaling. No game callback used the Canvas smoothing flag or the old staging buffer.

## The slots

At `231eafa2`, the street kept its units in five fixed records (`Slots.items`, `src/streets/playfield/slots.ts`), with the instances beside them by record number (`UnitRoster`, `src/streets/playfield/roster.ts`). Alex ruled on 2026-12-18 that the slots go and that nothing is kept for compatibility with them. The street now holds one list in the order of arrival (`StreetUnits`, `src/streets/playfield/street-units.ts`), and a unit that comes in gets a state of its own (`newUnitState`, `src/units/state.ts`).

Removed: `Slots` with `items`, `at`, `allSlots`, `highestFree`, `lowestFreeWithRoom`, `free` and the constants `SLOT_COUNT` and `PLAYER_SLOT`; `startingSlots`; `Slot.index`; `UnitRoster` with `get`, `create`, `release`, `of` and `clear`; `UnitSpawner.clearSlots`, `startUnit`, `resetMotionAndFrames` and the place argument of `spawn`; `UnitPlaces`, `UnitsInPlaces` and `RoomKeeper.spawn` of the units' context; in the unit layer the draw order by record number, the first-pose origin correction of a launched unit and the clearing of an empty record's pose.

Writer trace at `231eafa2`: `lowestFreeWithRoom` was called only by `Playfield.enter`; `highestFree` only by `Character.launch`; `UnitSpawner.spawn` only by those two; `startUnit` and `resetMotionAndFrames` only by `spawn`; `clearSlots` only by `Playfield.clear`; `allSlots` only by `clearSlots`, `Playfield.empty` and the count of room holders; `UnitRoster.release` only by `startUnit`; `Slot.index` was read by Shorty (whether its partner was the player), the black belt and `Unit.partnerCommandMatches` (the unit of a partner's record), the unit layer and the roster. What each did is now `StreetUnits.hasPlaceFor`, `roomHolders`, `admit`, `unitOf`, `leave`, `empty` and `clear`, and `UnitSpawner.enter`, `launch` and `spawn`. No action, script or callback selected a record by its number.

This removal changes play, on purpose; [compatibility](compatibility.md#encounters-and-scoring) summarizes how the roster behaves. Restore with `git show 231eafa2:src/streets/playfield/slots.ts`, `roster.ts`, `spawner.ts`, `playfield.ts` and `unit-layer.ts` beside it, and `git show 231eafa2:src/units/state.ts`.

## The thug's knife

At `5d09c3f7` only the Thug’s `launchBlade` method spawned the knife in play
(`git show c32e00b6`). The overhead swing selected the default double cut, the two
thrusts selected the upper or lower cut, and the crossing slash selected the crossing
cut. No street, drop, player action or other enemy requested that spawn. Only the
blade registered the three extra starts. The old death branch repeated the crossing
cut, but the blade accepted no blows, lost no stamina and was exempt from timeouts.

The [thug](../../src/units/enemies/thug.ts) now owns those four sequences.
`swing` replaces `beginLinkedImpact`, `doubleLinkedImpact`, `upperLinkedImpact`,
`lowerLinkedImpact`, `crossingLinkedImpact`, `upperCut` and `lowerCut`. The fighter
checks for prop space at wind-up. Each committed stroke is checked before the fighter's
next action. Changing commands cancels the rest. The return cut still reaches from
the other side after the third stroke. The contact point scrolls with the street.

The two body pictures now include the blade. An intervening fighter can cover it,
and a recoil pose no longer leaves a detached blade behind. Comparing the 84 scripted
journeys against `5d09c3f7` found 29 changed presentations out of 60,328.

After the playfield change, the gauge script kept trying to hit opponents that had
left the street. Both builds stalled on street three. The script now holds the two
fighters in view and checks the selected opponent after each exchange. With that
setup, all 84 journeys finished against `f4c02509`. Of 45,310 presentations, 25
differed. Ten were in the gauge setup, where repositioning the fighter now moves
the attached knife with him. The comparison still reports these differences.

The [knife tests](../../tests/thug.test.mjs) exercise the four moves from both
sides, their damage and timing, blocked throws and interruption. At `5d09c3f7` the original projectile is available with `git show 6fad8616`.
Use `git show 9d33b594 > diagonal.png` and `git show 7b8dd795 > horizontal.png`
to recover its two pictures.

## Gorilla arms and Black Belt punches

At `cce7a09c`, a search of `src` for `GorillaAttack`, `KarateHands`, `LinkedAttack`
and `SecondaryImpact` found these writers and selectors.

- Only the gorilla's `projectileAttack` launched the linked arm swing.
  `swingGorillaArms` and `shouldKeepSwinging` ran on that extra unit. The other
  launch, in `jumpAttack`, used the default start for `spinBanana`. The
  [banana](../../src/units/projectiles/banana.ts) keeps that start and flies independently.
- Only the Black Belt's `fireBlast` launched the hands. `firstProjectile` selected
  `firstLinkedImpact` and `secondProjectile` selected `secondLinkedImpact`.
  Both ran `blast` at a fixed point. No street or other enemy started either move.
  The purse sheet also named both hand images. Its only move flies straight with
  `thrownFirst`, which selects `Purse`. No move selected either alias.

The [gorilla](../../src/units/enemies/gorilla.ts) and [Black Belt](../../src/units/enemies/black-belt.ts)
now own their hits. The [swing](../../src/units/enemies/swing.ts) reserves the
same space as a thrown object, scrolls with the street and resolves each stroke
before the fighter acts. A gorilla can still finish a committed swing after a
stagger. The recoil pose shows no detached arm. The [attack tests](../../tests/attached-attacks.test.mjs)
check both facings, damage, timing, interruption, blocked attacks and the banana.

To compare the 46 tapes, use the same keys, random draws and clock in both builds.
In the old observations, count the default gorilla projectile as a banana, omit
the other arm and hand records and name each visible extension on its owner.
The old arm drawing overlaps the gorilla's recoil for ten frames of the victory
tape. The new fighter shows his recoil pose on those frames. No other state
fields differed. The old projectile routines and artwork remain at `cce7a09c`
under `src/units/projectiles/` and `assets/graphics/sprites/` in `gorilla-attack`
and `karate-hands`.

## Separating display refresh, rule time and unit data

The starting point is `c4e27bd0`. These changes replace TypeScript interfaces. All playable moves and reactions remain selectable. A source search on that commit and on the replacement commits gives these callers and writers.

- In `c35da5e8`, `present` was the only caller of `streetPictureDue`. Its accumulator skipped pictures based on `framesPerSecond`. The browser now refreshes between completed turns (`432dd44b`), sampling sprites once per turn (`f1361f67`). No street or unit selected the old drawing policy.
- `finishFrame` alone called `waitUntilFrameIsDue`. The other callers of `readTick` and `waitTick` scheduled impact noise, stills and sound. They use millisecond deadlines or the mixer interval in `c35da5e8`. The browser and the scripted clock supplied the old tick methods. Only the scripted clock and recording speaker retain tick labels for test data. Search for `readTick`, `waitForNextTick` and `waitTick` under `src` to check this boundary.
- `purseBonus` was constructed by the game and reset when a session began. The game forwarded it through the playfield. Only the granny called `grow`, `spend`, `noteGrowth` and `chanceSteps`. The first two wrote the capped counter, the third remembered the last observed count and the fourth selected a probability. In `edf0b5cf` these operations live in the same moves and read the current player's `purseProgress`. Fresh player records replace `reset`, `current` and `of`. The granny, gorilla and biker now supply their own per-game state initializers.
- The only callers of `motionOptions` were the player's jump and the bomb's bounce. In `1c359df2` their first pose carries `unitsPerSecond` directly. Later poses inherit that motion. The trace adapter translates the new pose fields back to the recorded hold and speed. It also checks the two contact distances formerly read from player poses (`d23cfae8`).
- The callers of `passClockFrame`, `stepClearing` and `timeIsUp` were respectively `finishFrame`, stage completion and the lobby demo exit check. In `abf5e2c6` each advances its timer by elapsed game milliseconds at the same point in play. Demo gestures still consume choices on command reads.

The recorded yield sequences, stage transitions, complete pictures and sound requests remain the checks for these paths. No original action table entry, input tape or expected picture was removed.

## Unit declarations and street ownership

The starting point is `85e54c56`. All selectable actions, impacts, starts and reaction poses remain available. The changes below remove TypeScript indirection. They preserve the original scripts. The source at the starting commit and the checkpoints below show the callers on both sides of each move.

- `edb6b9e2` moves the 26 player modules into `src/units/player.ts`. Button selection, street attack assignments and impact and signal responses still select the same generators. Callers of the old function properties that supplied hits now read the named attacks in the player definition. `91cddc05` groups each of the other units’ poses and attacks with its moves.
- `655841dd` replaces one test and one response per phase with an ordered list. Only `beforeFrame` fires the pending decisions. The unconditional phase runs first, followed by the interruptible phase if permitted. The shipped scripts install the same conditions with their original suspension policy. The yield adapter translates the syntax of single choices into the recorded form.
- `3ed9503b` removes `.cast` and `.family(pictures)` from the declaration API. The only consumers were the shipped roster, street scripts, example pages and tests. A declaration now provides its entrances and resolved pictures directly. The playfield looks up the very entrance objects used by the street. `5d66249b` moves the names used in recordings to a test adapter. Runtime references use the declarations themselves.
- `d8e0d38d` removes `UnitServices` and `UnitUpdate`. Only `award` asked the per-turn services to redraw lives. The game now updates the panel on the same successful session award. The animation cycle, resume and refresh read the live script’s removal flag, which was the sole source of the copied result. No action selects a callback through that object.
- `c66cfd22` replaces the signal eligibility getter with a per-sender decision. Only the playfield’s broadcast loop queried it. All shipped hits still stop at the first contact.
- `8191a893` moves the special grab response into the bulldog. The bulldog alone set `answersHoldWithBubble` and the player's forward throw alone read it. The throw now calls the held unit at the same point after contact. The recording adapter observes which unit asks the holder for that bubble. The other readers of `targetIs` still check the live target’s weight. Invisible Shorty keeps the same patrol factory and blank poses. Each projectile and prop has a separate declaration. The playfield collects shared companions once.
- `0c8eef41` checks the module and definition for each shipped kind and plays a custom street with only a shared player. The comparison tool can read both the old service arguments and the new game inputs.

The original pose and entrance order matters to the geometry and placement scenarios. The shipped list keeps that order independently of when a script requests a companion. The recorded fixtures and gameplay tapes are unchanged.

## Browser impact waveform

At `5298406a`, the only caller of the private `fillWithPulses` was `playNoise` in
`src/audio/browser-audio-sink.ts`. Only that method read `MAX_BUFFER_SAMPLES`, the size limit
for the old sample buffer. Neither symbol was selectable by an actor, a score or an original
callback. The game requests `impact` on a shaking frame through the synthesizer and waits its
duration. The recording speaker reads that duration. The browser now schedules the same number
of random periods on a native oscillator and needs no sample buffer. The seeded page replay
in `tests/browser-e2e/node-game.mjs` still consumes one random draw per pulse.

The 19 pitched effects at the same commit are still exported under the same names. Their
individual part generators moved to JSON scores and the shared part reader in `e53d1ad6`.
The synthesizer starts them through `track.channels()` as before. No actor, priority, sound
request or music position was removed.

## Two-player mode

Removed on December 21, 2026 at the owner's request: the game is for one player. The only writer of
a second player was the title menu's "2 PLAYERS" row (shortcut `2`), which is gone. With it went
`Session.players`, `alternate`, `turn`, `isTwoPlayerGame`, `passTurn` and `gameOver`, the
`Player.earnsTimeBonus` flag that only a hand-over cleared, the HUD's second player panel and the
portraits swapping sides on the second turn. Restore from the parent of the commit "Offer no player
count on the title menu".

## Sound priorities

At `ece454d7`, on December 21, 2026 at the owner's request, every effect mixes and the speaker's
choice between sounds is gone. Removed: `SoundPriority` (`src/units/sound-priority.ts`), the
priority argument of `Unit.sound`, `GameAudio.play` and `synthesizer().play`, the synthesizer's
single selection (`playing`, `reason`, `select`, `begin`, `step`, `stepMusic`, `refresh`,
`restartPending`) and the game's extra-life guard.

1. **Writers of a priority.** `rg "SoundPriority|sound-priority" src examples` found only calls of
   `sound` and `play` that passed a constant, and the two example enemies. No priority was stored,
   computed or read by a game rule.
2. **Readers of the selection.** `audio.playing` was read outside the synthesizer only by the
   extra-life guard in `src/game/game.ts`, and `audio.reason` only by Punch Lab's Sound Check. No
   unit, score or timing depends on which sound is heard.
3. **Behaviour that changes.** A request that used to be turned away now sounds (in the event table,
   the granny's second turn). A repeat of the cue already sounding restarts it. A second extra life
   restarts the chord.

The recordings' tests keep a single speaker of their own, `tests/adapters/recorded/speaker.mjs`.

## Synthesis of effects in the page

After `6337a0d9`, on December 21, 2026 at the owner's request, every effect plays from a recording of its
score (`assets/sounds`, made by `tools/audio/bake.mjs`). Removed from the synthesizer: the performances
of pitched effects, the bend out of the theme's notes (`bendMs`, `under`), `sounding` and
`isPlaying`. Removed from the sink: `playPatch`, `stopPatch`, `stopPatches`, `releaseEffect`, the
oscillators of each pitched effect and the rendering of patches when first struck. A `Patch` lost its
`loop`, `priority` and `duckDb`, which belong to the `Cue`, and a `Track` its voicing.

1. **Who asked for them.** `rg "playPatch|stopPatch|releaseEffect|isPlaying|sounding|bendMs|\.voicing|\.patch" src examples`
   found the synthesizer, the sink, the score reader and Punch Lab's Sound Check. Units and the game
   only pass a sound to `sound`, `play`, `playNoise` and `stop`, and none reads an answer.
2. **What remains.** Three oscillators for the theme. The arithmetic that renders patches and pitched
   scores serves the baking tool, the tests, Punch Lab and units with a sound of their own. The page's
   bundle holds none of it.
3. **Behaviour that changes.** The jump, Granny's turn and her purse no longer slide out of the
   theme's notes in their first 18 to 24 ms. A pitched effect starts when it is asked for instead of
   on the next tick. The theme keeps one tempo: it used to run on shorter ticks under a pitched effect.
   Starting the theme no longer ends the effects.
