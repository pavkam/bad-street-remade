# Renderer workspace field liveness

Prepared from accepted main f07670c52b613258c4b10040091b1cfbf012fc85 before the time-bonus milestone. Production source matches the keyboard worktree on this revision. Keep a fresh baseline after task 87 lands.

| Field | Archived address | Production use after declaration and defaults |
| --- | --- | --- |
| descriptorPointer | 7546–7547 | Session reset; three whole-word writes in BackgroundWorld. The only reads preserve the other half of this same field. The descriptor record carries firstRow into initializeBackgroundColumnSlot. The explicit color argument controls overlay allocation and fill. |
| motionCalculation | 7560–7561 | Session reset; two BackgroundWorld writes (linked slot low byte and overlay pointer word), three EntityMotion writes (negative movement distance, player position, facing correction). Four syntactic reads preserve the field’s own high byte. Column delay, overlay cursor, movement clamp and corrected X use their respective locals. |
| spriteBank | 3075–3076 | Initial value only. The original forward and mirrored tile-cache copy routines used this bank; current frame identities and BMP renderers address decoded frames directly. |
| assetColumns | 2A5E | Final first-cell/stride cursor copied after assignAssetVariantStorageOwner finishes. Ownership and offsets have already been written from local cell and column values. |
| assetRow | 2A5F | A final zero after the ownership loop; its indices and limits are local. |
| assetColumn | 2A60 | A final zero after the ownership loop; its indices and limits are local. |
| assetParameter | 2A61 | Initial constant 138 only. Executable byte at the entry of assignAssetVariantStorageOwner is 8A. The catalogue has no direct data candidate at that address. |

The central component layout expands all seven bindings across ten bytes, with exactly one binding per byte. The five image-buffer bindings begin at C000 or later. At the original instruction level these bytes have many real readers, including the stamina HUD, score display, descriptor decoding, ownership loops, geometry and sprite cache. Their present-day work resides in ordinary locals, typed records and bitmap assets. The original use and the projected image are observable in the research tools.

Production has no indexed or dynamic reads of RenderingWorkspace. Preserve the neighboring workspace fields temporaryValues, tileIndex, sourceOrOverlay, tileCursor, cursorCopy and savedScore, and keep all column/overlay, entity, score and owner-cell state. Source changes would be limited to src/data/defaults.ts, src/game/components.ts, src/game/entities/assets.ts, src/game/entities/motion.ts, src/game/rendering/scene/renderer.ts and src/game/world/background.ts.

## Offline boundaries

The frozen original-components codec binds each field individually (4465–4554), including byte halves of the three words. OriginalAssetImage.readWord/writeWord and its byte setters expose the old storage. Frozen actor assets/motion/workspace reference implementations and the original RAM comparison helpers can still observe the bytes. The asset-owner routine differential explicitly compares 2A5E–60 as well as the real owner grid. The geometry routine differential includes 7560–61. The game/lifecycle projected RAM comparisons include the motion word, with 7561 already excluded as retired display scratch. Full projected images also feed actor and level comparison hashes.

There are additional import-time aliases outside the browser's content ranges. The frozen definitions decoder deliberately reads 256 variant rows and 128 instrument pointers. On an image of the executable, flipping each candidate byte individually changes storageMask for variants 26–29 (2A5E–61), or settings for instruments 67, 68, 80 and 81 (7546, 7547, 7560 and 7561 respectively). The sprite-bank pair did not affect decoded definitions in that experiment. The browser uses ten variant records and 39 instruments. The frozen image serializer also initializes 2A5E–60 from the tail of assetConflictMasks at 2A56, indices 8–10. In the game the mask lookup follows a guard that restricts the current variant to 0–7, and the preserved original conflict-mask array remains independent of the loop scratch. See offline-aliases.json and its executable probe; keep the offline image/table behavior on the evidence revision.

Retain those historical assertions on the accepted evidence revision. For a production retirement, never import the old byte codec into the runtime. If comparisons still bridge the retired and native implementations, identify just these ten bytes as retired format storage and preserve the full owner grid, live motion and column/overlay data, all other shared workspace values, pixels and sound. Do not mark all renderer workspace as scratch.

## Independent replay

The local prepare.sh script takes an exact accepted revision, archives its own production sources, assets and replay driver, builds them, then runs capture.mjs with ordinary state and again with writes discarded and alternating A55A/5AA5 reads for the seven fields. Both runs independently verify the existing per-interval original actor/session/pixel digests, baseline presentation and sound digests, and every random request. An additional SHA-256 stream covers each gameplay frame's still-live renderer workspace values, all owner cells and entity views, columns and overlays, all entity records, active and alternate players. Production input, clock, randomness and zero-vs-multiple-write ordering remain under the same test scripts.

On f07670c both runs produced the same complete 57,103-byte observation file (SHA-256 cbad4799a0d8024a5d52c06546cbf6cb8535484fc04a9636df0372f4f3c5360b). There were 26 runs, 6,420 gameplay frames, 210 comparison intervals and 794 random requests. The discarded-write probe counted 15,004 reads/15,030 writes for descriptorPointer, 2,764 reads/5,382 writes for motionCalculation and 674 writes each for assetColumns, assetRow and assetColumn. No post-construction spriteBank or assetParameter access occurred. These paths include all ten level openings, death/restart, exclusive drops and an actual level completion. They do not exhaust the game.

After the time-bonus checkpoint, repeat prepare.sh using its accepted hash. After the scoped implementation, run capture.mjs with the changed build, mode "after" and a new output path. That mode requires all seven own fields to be absent. Compare with the new baseline using cmp. Report the two actual hashes and independently verified checks; a pre-migration poisoning comparison alone is not a post-migration result.


The post-bonus main checkpoint 2aeb0b703666a170c38c3a2dae7d3dc58287eeb0 completed the same two captures with exit 0. All 26 existing independent-oracle interval comparisons passed for each run. The ordinary and poisoned results, including extra state, shared the same cbad4799…360b digest as the earlier main on these particular tapes. The bonus fix has its own threshold cases; these tapes do not measure those.

## Implemented on 0c00b06

The accepted combined score revision was archived and built before edits. All three captures produced exactly 57,103 identical bytes. The final replay digest and scope, 250 direct Unicorn comparisons, offline aliases, and retained fields are in docs/verification/renderer-workspace.json. The offline corpus retains both original scratch values and the decoded table aliases.
