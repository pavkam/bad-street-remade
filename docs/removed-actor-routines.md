# Actor routines removed because nothing selects them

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
   player's budget (`artwork-layout.ts`), and ranged 192 to 236 over all 42 tapes in CGA (29,992 updates; no update stopped its sequence early). So every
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
`StreetCamera.hitOffsets`, `hitOffsetPixels` and `phaseDuringHit`, and `StageUpdate.yielded`
(always true, no reader). Restore from the parent of the commit that adds this entry.

Traced: the two phase fields' only reader was the scene phase byte, removed above (low three bits,
never read); no TypeScript writer or original callback selects the offset elsewhere. The shake
itself is a row displacement (`SHAKE_ROWS`), not a column phase. The four draws of 100 per visited
scenery command stay as `StreetCamera.consumeHitOffsetDraws`, because they are part of the shared
random sequence: `tests/street-camera.test.mjs` pins their count and bounds, and the replay tapes
and the reference gate pin the sequence. `tests/street-camera.test.mjs` digests were re-recorded
from the code before this change with the two phase fields left out of each sample (gates and
draw counts unchanged); `renderer-initial-state.json` lost the two keys.
