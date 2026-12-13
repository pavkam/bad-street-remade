# Bad Street Brawler modernization work plan

Draft for the coordinator of Rex project 194. The inventory indexes all 661 paths at `a55f40de62648f5ed3aea9fcebfba6ae82557192`. The proposed labels below are local dependency references. Publish corresponding board tasks after independent inventory review. The only deliverables of #196 are the inventory and this plan.

## Content an author could edit

Use native TypeScript modules for scenarios, encounter choices, entity templates and appearance. TypeScript supplies references, types, control flow and source locations. The examples below specify proposed author-facing syntax. Keys such as `lastBlock` and `openingLead` illustrate labels an author would choose after identifying the corresponding art or phrase. Generated lookups are build output. Historical numbers can stay in a versioned test-only crosswalk to the original.

**Encounters.** A level owns its presentation, time, successor, checkpoints, encounters and references to a street and cast. Name the unit and comparison in a wait. Use native generators for interactions whose answers arrive next update. The level-one pilot should read along these lines:

```ts
export const firstStreet = level({
  successor: 'second-street',
  timeLimitSeconds: 160,
  street: streets.downtown,
  palette: streetPalettes.default,
  checkpoints: ['opening', 'second-encounter'],
  *opening(scene) {
    yield scene.enterPlayer()
    yield scene.spawn(cast.mafiosoA)
    yield scene.waitPastWorldColumn(50)
    yield scene.spawn(cast.mafiosoA)
    yield scene.waitPastWorldColumn(60)
    scene.signalEnemyTimeouts()
    yield scene.spawn(cast.mafiosoA)
    yield scene.spawn(cast.grannyA)
    // Remaining encounters use the same primitives.
  },
})
```

A named entry starts a fresh encounter at its saved checkpoint. The player still spawns on checkpoint entry. A blocked operation retains its original retry/skip result. Select the entry only once, preserve the original same-update flow into the next section, and preserve `repeatWhile` replies across the pause boundary. For a finite wave, ordinary loops and names suffice. Do not author instruction arrays, jumps to byte offsets or an interpreter for JavaScript.

**Long scrolling streets.** Artists open and edit a finished, lossless street image at its native pixel scale. The level names the panorama, checkpoint views and hold positions. For each graphics profile, the camera crops the finished image below the 32-pixel HUD. Preserve the 320 × 168 scenery viewport, scroll phase and earthquake motion, with actors, depth ordering and the live edge mask composited at runtime. Rebuild historical tile placements, colors and the floor offline to establish the base panoramas. Compare visible pixels before sharing an image between profiles or entries. Use a named entry-specific image segment or mask only for an independently verified difference.

```ts
const lastBlock = streetEntry({
  panorama: streetImages.fifthStreet,
  view: fifthStreetViews.finalCheckpoint,
  startWorldColumn: 132,
  holdAtWorldColumn: 223,
})
```

The names illustrate the authoring interface. The image reference resolves to finished art for each graphics profile. Layout 4's final checkpoint starts at world column 132 and its counter reaches 172 during prefill. Its logical view differs through its hold at 223. Continuous play reaches 233. Compare actual CGA and EGA pixels along both routes to establish the required image segment and camera bounds. The author can inspect the complete street in an image editor and change a facade there.

**Entities and movement.** Give each instance one identity and authoritative position, motion, combat, lifetime and current animation. The world owns deterministic ordering and capacity; the actor owns decisions, interrupted actions and linked object effects. Author named sprites, pivots, collision intervals, poses, motion in named units, spawn presets, action-specific chance thresholds, damage, cues and awards adjacent to the relevant action. A shared motion or hit rule can use a native function. A pose's displayed ink is independent of its hit interval. Preserve all fourteen blank BMPs. Give unverified poses stable local names until their action has actually been traced.

```ts
const niceDog = action(function* (actor) {
  yield actor.pose(bubbleImages.niceDog, {
    updates: 2,
    deltaY: -1,
    horizontalMotion: 'preserve',
  })
  // Lifetime, refresh and removal follow the verified sequence.
})
```

**Music and effects.** Use a compact UTF-8 text score with named cues, voices, phrases, patch changes, note names/octaves, exact durations in sequencer steps, explicit articulation and labeled repeat/jump destinations. Give a special no-new-pitch event its own token. Distinguish a release service step from ordinary elapsed duration. Expressions for counted repeats/forever resolve to named phrases at build time. The existing 78 patterns and 69 track streams map to 23 cues, with 39 instrument entries. Preserve the audible subset and prove any omitted parameter does not affect priority, pitch, service or status transitions.

```text
phrase openingLead
  patch lead
  C2   7 ticks   release-next
  E2   7 ticks   release-next
  G2   7 ticks   release-next
end
```

This illustrates the first pattern's raw scale degrees 1/5/8, octave 2, duration index 11 (7 ticks), articulation 0. Octave names identify pitch-table entries before patch transposition. Derive native frequency from the verified tuning table, retain patch 34's effective settings, and validate timing/requests against all existing cues. Also support held/retriggered gates, duration 14's one-tick release exception, pitch glide, vibrato, music interruption/resume and the independent 75-pulse impact. Author named gameplay cue requests (“extra life”, “bomb explosion”) with verified priority. Document the sequence-number crosswalk beside evidence. The browser already owns AudioContext and its resources.

**Screen text and other data.** Screen scripts should read like the game. Use strings with named bindings, left/top in grid cells, explicit space/erase and preserve-hole operations, named interface marks, paint spans and a separate continuation position. For instance `at(15, 10, text("STAGE ", field("stageNumber", { width: 2 })))` describes the existing stage-start label at cell 415. Use the original two stage digits' blank/leading-zero rules. HUD layout, glyph IDs, palette/foreground overrides, attract input choices, high-score seed names, demo timing and per-profile dither palettes each get a small typed asset owned by their subsystem. Mutable construction/respawn defaults belong to owner constructors or semantic start scenarios. Platform strides, clock system calls, clipping arithmetic and browser lifetime remain code. Classify every source constant by reader before deciding whether to author, compute, keep as a measured rule, or retain only in evidence.

## Proposed lanes

| Lane | Owns | Handoff |
| --- | --- | --- |
| Evidence and replay (E) | Independent DOS, accepted TypeScript and real Canvas observations. | Approved tapes, baseline checks and adapter version feed every implementation task. |
| Authoring and validation (A) | Shared typed references, diagnostics and build integration. | Small, usable authoring examples and stable names for all domain owners. |
| Streets and camera (W) | Finished panoramas, verified checkpoint crops or image segments, camera motion and holds. | One independently proven street at a time to its two level variants. |
| Scenarios (C) | Ten level definitions, checkpoints, waves and progression. | One accepted scenario at a time paired with the corresponding independent E4 tape. |
| Entities and combat (N) | World/actor ownership, coordinates, animation timelines, family rules and linked objects. | Per-family captures and known effects of former allocation constraints to renderer and scenarios. |
| Screen text and session (T) | Menu/HUD/high-score text, live bindings, score/lives/timer and player state. | Verified drawing and scoring exceptions to integration. |
| Music and effects (M) | Text notation, patches, logical scheduling, Web Audio lifecycle and percussion. | Cue names and measured timing to scenarios and actors. |
| Raster and artwork (R) | Per-profile panorama, glyph, UI, sprite, title and Canvas correspondence. | Accepted frame/edge/palette comparisons to streets and final verification. |
| Integration (F) | Dependency order, shared-file merges, checkpoints, documentation and removal ledger. | Reproducible working game, authoring guide, accepted coverage and precisely scoped gaps. |

## Dependencies and acceptance

Priorities are ordered P0 (gates), P1 (domain pilots and recording), P2 (expansion), P3 (retirement and integration). Use the pinned baseline plus the last accepted slice for comparisons. Shared files such as `components.ts`, `defaults.ts`, `resources.ts`, `controller.ts`, build, tests and registries require a single integration owner per patch. Read-only evidence work can proceed in parallel after planning acceptance. Each actual migration lands as one recoverable Git checkpoint after its checks pass. These are future tasks.

| Task | Priority and prerequisites | File scopes and action | Evidence and exit |
| --- | --- | --- | --- |
| E1 · Freeze the comparison contract | P0 · verified #196 | `tools/verify-reference.mjs`, `tests/replays/{scenarios,ending-routes,controller}.mjs`, both recordings, Chromium baseline and CI. Write down old/new adapters, original hash manifest and sources of each observation. | 22 general tapes + separate karate tape, 19,872 stage frames across modes, frozen native presentation/audio and six page cases remain reproducible. Label menu/checkpoint/mutated paths, P1/P2 and provenance. Deliberate actor-state, pixel, random-bound and one-tick-audio changes fail independently. |
| E2 · Decouple the archive from candidate layout | P0 · E1 | `tools/verify-reference.mjs`, `tools/build.mjs`, `tests/replays/controller.mjs`, `.github/workflows/verify.yml`, optional thin test-only adapter under `tests/reference/`. Make the candidate run its own lockfile, build, source roots, assets and public adapter. Keep the tag's oracle/build separate and pin its resolved commit. | Fresh checkout can verify uncommitted candidate edits, a renamed file and an authored extension without restoring old candidate code. Missing tag/input or ABI mismatch gives an actionable error. Same original hashes, archived checks and original captures still pass. A perturbation in candidate-owned content demonstrably reaches the differential. Document exact platform/venv requirements where portability remains limited. |
| E3 · Capture observable geometry and schedule | P0 · E1 | `tests/replays/`, `tests/browser-e2e/`, `tests/level-fixture.mjs`, new test-only observer. Use fixed clock/RNG/key edges. Add diagnostic first divergence by stage, tick, entity, visible x/y, palette and sound. | Alongside existing raw hashes capture final displayed RGBA, scene changes and ordered audio for scene gaps. Drive real page DOM for browser checks. Include an input-negative control whose pixels or resulting event change at the same tick. State-only respawn/frame counters remain labeled. |
| E4 · Independent acceptance tapes for each content variant | P1 · E2, E3 | Extend `tests/replays/`, `tests/fixtures/`, original test observer and `tests/browser-e2e/` with separately named recordings per variant. One tape task per variant below. | Each has an opening and closing interaction, source and seed disclosure, actual input presses/releases, expected score/hit or other outcome, final pixels in both profiles, ordered RNG and an audio witness. Prioritize natural endings for 6/8/9; retain their seeded/mutated existing coverage until a real clear is accepted. Record checkpoint restart after an earned checkpoint and alternating-player state where applicable. |
| A1 · Establish the authoring interface | P1 · E1, E2 | Pilot typed references for levels, presets, actions, images, palette swatches, music, glyphs and checkpoints under a proposed `src/content/` root. Touch `src/data/{types,definitions}.ts`, `src/game/levels/level.ts`, `src/index.ts`, `tools/build.mjs` only where the pilot needs them. Keep fixture-only mapping outside production. | A wrong image/phrase/checkpoint reference, invalid units or duplicate identifier fails with author file/location. One edited pose and string build and change the intended page output. Legacy IDs remain readable in diagnostic output. Validate both production and Node resource builds. |
| W1 · Record continuous and restart streets | P1 · E2, E3 | Read `src/data/{backgrounds,artwork,scroll-timing}.ts`, `src/game/world/background.ts`, scene setup/bands/frame and original routines. Keep city BMPs, motifs, tile placements and reconstruction tools in the offline evidence workflow. Sample all 26 states at first paint, each scroll position, holds and terminal state. | Original bytes agree on 42 motifs, 234 commands and 26 starts. Save both tile/color planes, actor-free visible composition and post-composition full frames. Show side-by-side restarts vs play-through; verify layout 4 checkpoint endpoint 223 vs opening 233 independently from DOS or record exact discrepancy. Verify hit-response RNG call schedule on paused/stalled interprets. |
| W2 · Author one long street with checkpoint variant | P1 · W1, A1 | Pilot layout 0, variants 1/6. Create a finished lossless panorama for artists to edit. Bind named profile images, checkpoint crops and bounds in street content. Feed the offline reconstruction from `src/data/{artwork,backgrounds}.ts` and original city BMPs. Compare each image against independent captures before switching gameplay. | Compare finished pixels at every reachable column and scroll phase of both entries in CGA and EGA. Layout 0 differs on its logical planes at 80–86. Add an entry-specific segment or mask only for verified visible differences. Editing the panorama changes the matching street pixel on the shipped page, including correct actor occlusion. |
| W3 · Switch the camera/viewport for the pilot | P1 · W2, E3 | `src/game/world/background.ts`, `src/game/controller.ts`, `src/game/rendering/scene/{bands,frame,renderer,setup}.ts`. Crop the finished street image at the measured camera position. Composite actors, dynamic foreground and the live edge mask in their original order. Retain side effects and avoid merging rasterizers. | Same visible presentations through the 40-column prefill, RNG bounds/count/timing, actor and linked-anchor camera offsets, shake, held/pause timing, CGA/EGA crop/compaction and level clear. Original and browser replay before and after each implementation step. |
| W4a–d · Author each remaining street | P2 · W3, W1 | One change each for layouts 1 (2/7), 2 (3/8), 3 (4/9), 4 (5/10). Scope to the corresponding finished panoramas, entry views and tests. Share a crop only after both profiles agree throughout that route. Keep palette selection and checkpoint names with the referencing variant. | For each: all legal openings/restarts/endings and last visible/final-held frame in CGA/EGA. Layout 2 differs on both restart paths. Layout 4 final checkpoint has a shorter run. Confirm layouts 1/3 and layout 4 second entry really can crop the opening before sharing them. |
| C1 · Author Level 1 end to end | P1 · A1, E4-1, W1 | `src/game/levels/{level,level_one,registry}.ts`, `src/game/world/stage.ts`, new authored Level 1 and its tests. Call named operations directly with immediate, wait or next-update behavior. Can first reference the existing street adapter. | Both checkpoint entries, a rejected spawn, accepted-without-spawn, role-based clear, timeouts, actual attacks and natural level 2 arrival. Compare per-frame spawns, pixels, RNG and sound. One author can change a wave and identify its expected first changed frame. |
| C2–C10 · Author one variant per checkpoint | P2 · C1, E4-variant; corresponding W4 slice before final street integration | Each task owns exactly its `src/game/levels/level_<word>.ts`, corresponding scenario and recording. Registry change belongs to the integrating task. Specific acceptance is listed below. | Compare all reachable entry scripts under backpressure, skip/retry, invalid checkpoints, exact ending frame and HUD number. Retain the original level until its accepted replacement passes all three verification suites. |
| N1 · Define entity/world contracts | P1 · E2, E3, A1 | `src/game/entities/{kinds,pool,spawn_presets,assets}.ts`, `src/game/actors/{registry,scheduler,actor,action}.ts`, `src/data/{entities,entity-rules,defaults}.ts`. First document a per-field read/write map and split world order, immutable preset and actor-owned mutable state. | Stable keys for 20 kinds/22 distinct presets. Same five slots, descending visitation and spawn conflicts/fallbacks, stale vs live linked references, player, effects, retry/skip/accepted-without-spawn. No second authoritative entity record. Independent slot reuse/stale-link and blocked-drop probes. |
| N2 · Coordinate and collision pilot | P1 · N1 | `src/game/entities/{motion,frames,geometry,render-geometry}.ts`, `src/data/{entities,entity-rules,sprite-frames}.ts`, renderer interfaces. Introduce named x/y/velocity, scene-to-screen projection, pivots, hit intervals, pending pose and previous-frame geometry. | Compare exact fractional movement, wrap edge, adjacent lanes, linked anchor, collision inequalities and dirty rectangles. Preserve selector 90/44, pending-frame 255 and the split geometry rule. Frame 128+ wraps its hit-box index modulo 128 while retaining its full mirrored anchor and dirty bounds (DOS 3596/361A). Include upper-exclusive horizontal and inclusive vertical tests with the extra lower-edge subtraction (3643–3644). Show same actor, prior/current frames, blank poses and mirror in both profiles. |
| N3 · Player and shared combat reactions | P1 · N2, E4-1, karate fixture | `src/game/actors/{player,combatant,game-actor,effect}.ts`, matching `src/data/actor-animations/{player,combat,recovery,movement,effects}.ts`. Introduce named pose/hit/sound events and explicit action ownership. Convert walk/idle, one attack, then one reaction per accepted change. | Compare player movesets by stage, momentum, held/released actions, save and resume inside a nested routine, death and refresh-facing, transformed render asset and two-player restart. Include exact Level 6 follow-up control and hit paths. |
| N4a–f · Convert each family and attachments | P2 · N2, N3, relevant E4 witnesses | Six separable family tasks. Own `src/game/actors/<family>.ts`, the referenced animation module(s), relevant entity content, and one test tape at a time. Families and required cases follow below. | Each family reproduces active slot, attached target, selected pose/duration, hit/score, RNG, ordered cues and output image. Preserve blocked allocation and blank images. |
| T1 · Author screen copy and initial outcomes | P1 · A1, E3 | `src/data/{tile-text,hud-layout,input,defaults}.ts`, `src/game/rendering/tiles.ts`, `src/game/{session/{hud,high-scores},input/controls}.ts`, `src/game/actors/player.ts`. Migrate stage-start text first, then menu, high scores and HUD. | Show actual text and glyphs rendered with dynamic digits/markers, literal spaces, sparse gaps, mark/erase, tail cursor and paintSpan. Reproduce menu selection, name blink/backspace, stamina/lives and ranked/unranked 70/89 waits. Demo choices retain RNG calls and timer semantics. Verify label coordinates, returned cursor and paint spans against the actual 40-column grid. |
| T2 · Move session rules/defaults to owners | P2 · T1, N1, E2 | `src/game/{components,session/{score,players,hud,high-scores}}.ts`, `src/data/defaults.ts`, score/time and lifecycle fixtures. Extract game-start/respawn seeds, thresholds and typed player/session values per subsystem. | Same threshold exceptions on both score bars, incoming progress copied to both, attract/name/menu transitions, P1/P2 bonus fixtures (including nondecimal redraw operand), user controls and all timed presentations. Check two concurrent games and repeated browser restart. |
| M1 · Recover score and define text grammar | P1 · E1, E2, A1 | `src/data/{music,instruments,sound-tables,defaults}.ts`, `src/game/audio/{tracks,speaker,tuning}.ts`, `tests/audio-effects.test.mjs`. Document raw-to-note/tick/gate/patch crosswalk and source time units. Pilot a melody plus a sound effect. | Readable text score validates at build time, with diagnostics for invalid patch, phrase and loops. Expand 78 patterns/69 tracks in sequence-local context; round-trip articulation 0/64, 0/no-new-pitch and duration-14 gate exception. Pilot yields same native request traces. |
| M2 · Migrate all music/effect cues | P2 · M1, E3 | Proposed score/patch files and `src/game/audio/{tracks,speaker}.ts`, cue priority in `src/game/actors/game-actor.ts`. Migrate score representation before any mixer changes. | 23 × 64-tick existing traces pass. Add extended traces for loop/jump, strict priority, duplicate suppression, effect ending, fade and resuming saved music; preserve exact request order and native Hz. Confirm a deliberate one-note edit changes the expected segment. |
| M3 · Simplify native playback and exclusive percussion | P2 · M2 | `src/game.ts`, `src/game/audio/{impact-noise,tuning,speaker}.ts`, `src/game/controller.ts`, audio/browser tests. Retain native oscillator/noise/gain and monotonic game clock; schedule in audio time only if event agreement holds. | Verify replacement bursts, most recent requested tone resumption, toggles, silence, unavailable audio, repeated start/dispose, 75 pulses/80 ms texture and ordered requests. Preserve native calibrated frequency and single-output arbitration; acoustic identity remains out of scope. |
| R1 · Draw from named art and renderer units | P2 · N2, W3, T1 | `src/resources.ts`, `src/game/rendering/{display,video-format,video-buffers,sprites/*,scene/*,raster/*}.ts`, `src/data/{artwork,palettes,drawing-rules}.ts`. Decouple the title palette layer and opening adapter independently from street/sprite changes. | Retain the 256 original city swatches and their digests offline. Production art includes the finished panoramas, 76 glyph/UI images, 142 ordered sprites with fourteen blank frames, and opening art. Check source digests, original opening bytes, live glyph-255 edges, profile colors, clipping and complete page frames. Trace non-street users before retiring city imports. Separate displayed RGBA from raw bank parity. |
| F1 · Retire archived encodings and close the ledger | P3 · all domain slices and per-variant verification | `src/data/`, `src/game/encoding.ts`, legacy numeric fields under `src/game/`, `src/index.ts`, build, architecture test, README and authoring notes. Remove candidates only after final reader/effect/archived compatibility decision. | Every indexed convert/retire row has an owner, destination and witness. Production bundle contains only authored content, native game rules, separate CGA/EGA rendering and Web APIs. Inspect both production bundles for finished panoramas and the absence of city-bank imports, motif tables, tile placement streams and painters. Rebuild street images offline and compare pixel digests. The evidence tag and old recordings remain reproducible. Verify clean install, all three suites, shipped page and an author edit from source to visible/audible change. |

## Individually verifiable task scopes

Each level has two actual work items: capture E4 before that variant changes and implementation C after its baseline is accepted. Keep E4 captures independent of the candidate scenario. The “old ending” column specifies what the existing evidence really exercises.

| Variant and files (`src/game/levels/` + proposed content module of the same name) | Old ending / dependencies | Required additional or regression witness |
| --- | --- | --- |
| 1 · `level_one.ts` | Menu → 2, 160 s, street 0. Pilot C1. | Mafioso strike/225 points, pause at 80, earned second entry and natural clear at 906. Compare restart entry at 40 to scrolling from zero. |
| 2 · `level_two.ts` | Menu → 3, 150 s, street 1. C2 after C1/E4-2. | Waves through 60 and 140, hold behind gorilla, clear selection. Earned checkpoint at frame 626 and successor at 1067 in victory tape. |
| 3 · `level_three.ts` | Menu → 4, 150 s, street 2. C3 after C1/E4-3. | Green foreground, all three entries, final repeated wave through 160 and natural 1039 arrival. |
| 4 · `level_four.ts` | Final checkpoint → 5, 150 s, street 3. C4 after C1/E4-4. | Earn restart, verify waves through 150/185/225. Preserve heart at 46, later bomb at 470 in death tape; final checkpoint clear reaches 5 at 363 in ending tape. |
| 5 · `level_five.ts` | Final checkpoint → 6, 150 s, street 4. C5 after C1/E4-5. | Earn/re-enter final section, waves through 94/150/172/220. Compare checkpoint-specific hold 223 vs continuous 233 and successor arrival 1212 on old ending. |
| 6 · `level_six.ts` | Seeded and schedule truncated → 7, 120 s, street 0. C6 after C1/E4-6. | Capture full unshortened reinforcement/clear; old setup suppresses waves after 140. Preserve karate running-jump follow-up and death/restore. Existing synthetic arrival at 275 is a separate check. |
| 7 · `level_seven.ts` | Second checkpoint → 9 (display 8), 130 s, street 1. C7 after C1/E4-7. | Gorilla reinforcements, carrier bomb/explosion at checkpoint and second wave through 144, old arrival 619. |
| 8 · `level_eight.ts` | Final checkpoint plus forced end → 10, 140 s, green street 2. C8 after C1/E4-8. | Capture unshortened final wave through 165, karate reinforcements and post-hit composition. Old schedule override after 180 arrives at 244. |
| 9 · `level_nine.ts` | Final checkpoint plus forced end → 8 (display 9), 150 s, street 3. C9 after C1/E4-9. | Capture complete gorilla reinforcements and wave through 234; old override after 180 arrives at 364. Keep display order distinct from variant ID. |
| 10 · `level_ten.ts` | Final checkpoint → 6 (display 11), 150 s, street 4. C10 after C1/E4-10. | Full final wave through 218 and both end-cap lengths; old checkpoint arrival 753. Verify first loop and independent decimal stage-digit carry. |

| Family task | Owned actor modules (under `src/game/actors/`) and data group | Acceptance witness |
| --- | --- | --- |
| N4a · Mafioso and attached blade | `mafioso`, `mafioso-blade`, respective `src/data/actor-animations/` | Distinct A/B presets, four impact selections, upper/lower/crossing target anchor, interruption followed by actual visible strike. |
| N4b · Granny, thrown objects and carriers | `granny`, `granny-purse`, `scalper-base`, `scalper`, `invisible-scalper`, `thrown-object`, `bomb`, `flying-heart`, `invisible-projectile` and associated data | Split by family into individual checkpoints. Compare purse/collectible behavior, real heart stamina/points, bomb explosion, mutual exclusion and blocked attempts; trace hidden models as behavior-only roles where no level spawns them. |
| N4c · Gorilla and bulldog | `gorilla`, `gorilla-attack`, `bulldog`, associated data and shared canine routines in `game-actor` | Arm versus banana, attached motion, dog leap/timeout, restart and RNG-driven screen response. Serialize edits to the shared base. |
| N4d · Karate | `karate-guy`, `karate-hands` and their pose data | Both hand impacts, saved action identity and linked-attack block policy; dedicated Level 6 original tape and a second allowed/blocked follow-up. |
| N4e · Basketball, Fatty and motorcycle | `basket-baller`, `basketball`, `fatty`, `motorcyclist` and their pose data | One checkpoint per actor family. Ball launch, Fatty-specific player interaction, motorcycle impact/exit plus its retained hidden frame; real encounter + focused spawn tests. |
| N4f · Speech and shared effects | `speech-bubble`, `effect`, related recovery/bubble content | Three phrases select distinct images; timer end releases only once, action-specific follow-up blocking and removal restores the right background. |

## Integration gates

1. Verify inventory path equality and dispositions first. Freeze recovered behavior and classify source, accepted TS baseline and platform-specific effects in the observers before migrating a component.
2. Keep read-only source extraction, scenario drafts and candidate adapters side-by-side with the accepted implementation until comparison succeeds. Mark seeded starts, forced events and any untested paths in the task. Never use candidate output as its own independent expectation.
3. For each landing, run `npm run verify`, `npm run test:e2e:browser` after installing locked Chromium when applicable, and `npm run verify:reference` for gameplay, rendering, sound, timing, content or correspondence. Compare the same inputs, random bounds/results and monotonic clock. Inspect the first divergent state/pixel/request and fix the changed component before accepting the next.
4. Record the accepted commit, exact checks, both profiles, and remaining scope per task. Keep implementation out of the planning turn; the coordinator verifies deliverables and publishes the board.
