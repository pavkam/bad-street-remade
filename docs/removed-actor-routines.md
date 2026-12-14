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
