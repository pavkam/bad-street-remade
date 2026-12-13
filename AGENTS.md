# BADSTR: faithful decompilation and TypeScript reconstruction

## Current direction: restore, then refactor one component at a time

The broad actor/level/Canvas rewrite was reverted on 2026-10-15 after the user reported regressions in colours, level openings, death, mutually exclusive bomb/life drops and audio. The running game is based on `.analysis/native-composition/before`, with the verified incremental level and actor migrations described below. The rejected rewrite is preserved in `.analysis/rollback-2026-10-15/rejected-rewrite` for research only; do not import or reactivate it.

Modernization remains the goal, but gameplay, presentation and sound must survive each change. Change one component per step and keep the remaining runtime intact. Compare identical input, randomness and clock scenarios against the restored baseline, including complete rendered frames and sound requests where relevant. A passing unit suite alone does not establish gameplay parity. Do not delete a field, constraint or ordering rule as DOS bookkeeping until its observable effects have been established. In particular, preserve mutually exclusive drops and lifecycle transitions.

Finish and verify each component before beginning the next. Keep a recoverable checkpoint for each accepted step. See `docs/incremental-refactoring.md` for the regression scenarios and acceptance criteria. Do not perform another wholesale runtime replacement.

The stage-schedule migration (2026-10-19) now covers all ten content variants and 26 reachable checkpoint entries. `src/game/scripting.ts` provides a synchronous generator runner with typed replies; `src/game/levels/level.ts` owns typed encounter state; each `level_*.ts` defines its stage configuration and encounter code. Normal TypeScript loops replace stage-table branches. `StageDirector` assembles levels; background/lifecycle consumers read the same encounter record. Original stage programs, interpreter, byte encodings and continuation correspondence are verification-only under `tools/verification/levels/` and tests. Do not restore `src/data/stage-scripts.ts`, stage cursors or a production bytecode fallback. Drawing algorithms and sound sequencing retain their existing paths. See `docs/levels.md`. Before/after and per-variant checkpoints live under `.analysis/all-stages-2026-10-19`; earlier Level One checkpoints remain intact.

Actor classes under `src/game/actors/` own their behavior and rule methods. Shared combatant, effect, thrown-object and carrier classes implement actual family behavior. `GameActor` owns typed action selection, request policy, lifecycle, reactions, repetition and suspension; `PlayerActor` owns input and level movesets. Do not restore `BehaviorActor`, `ActorRules`, a separate command service, standalone generator scripts, numeric command arrays or packed request fields. Spawns use named behaviors; impacts and signals select direct bound methods. Keep the explicit facing-at-refresh and linked-follow-up policies: they preserve observable effects formerly hidden in command values. Effects execute inside methods before yielding primitive scheduling markers. Pool/motion/geometry/rendering retain references to each actor's same Entity record. Preserve descending actor order, exclusive drops and suspended generators. See `docs/actors.md`; current recoverable checkpoints are under `.analysis/actor-ownership-2026-10-19`. Frozen numeric formats exist only under `tools/verification/actors/` and offline fixtures.

The resource-loading layer is removed. Do not restore `src/game/assets/resources.ts`, `src/data/resources.ts`, `GameResources`, resource IDs, original filename tables or DOS error/key-wait behavior in production. `src/resources.ts` owns bundled BMP imports, decoding, artwork types and the opening-image adapter; it contains no DOS loading API. `GameArtwork` describes the decoded content; `SceneRenderer` owns primary/overlay tiles, bitmap references and row access; `SceneSetup` owns title layers and their opening-image adapter. `BadstrGame.run` initializes these owners directly from prevalidated bundled artwork in the original order. Preserve the glyph-255 shared edge mask. Old loaders/startup live only in offline codecs and fixtures. See `docs/artwork-ownership.md`; before/accepted checkpoints live under `.analysis/resources-removal-2026-10-19`.

We are decompiling the original DOS executable and rebuilding the same game, function by function, in TypeScript. This is not a similar game or a redesign. Original bytes and decoded data establish the game rules and content. The current direction explicitly permits modernization without preserving DOS implementation compatibility. Prefer JavaScript facilities and meaningful domain state; retain the original game identity, controls and CGA/EGA artwork. Do not invent replacement gameplay.

## Architecture requirement

Level definitions are the sole production source for progression, time limits, background layout IDs and scene palettes. Consumers use `getLevelDefinition`; do not restore `src/data/stages.ts`, `StageDefinition` or `GameDefinitions.stages`. Shared palettes belong to `src/game/levels/appearance.ts`; named color slots follow the actual game palette, not standard BIOS color numbers. Frozen tables and their pre-cleanup readers remain verification-only.

Script helpers perform effects directly and return only primitive `ScriptSignal` scheduling markers. Level scripts are methods on the level class and use `yield this.spawn(...)`, `yield this.absoluteProgressWait(...)`, etc. Actor sequences call instance pose/lifecycle methods before yielding. Do not recreate yielded request objects, a `perform(step)` dispatcher, or forwarding `LevelXScript` classes. Blocked methods register their own retry closure; preserve same-update continuation, next-update pauses, wave replies and cancellation/resumption timing.

Production code uses explicit domain parameters, local variables, direct named calls and meaningful typed results. No shared register/flag frame, instruction pointer, numeric machine-code continuation dispatcher or simulated call stack. Renaming CPU machinery does not satisfy this requirement.

Recover signatures from original callers, including interior entries and shared tails. Turn saved temporaries into locals, inline arguments into ordinary parameters, stack-built sprite records into typed spans, and nonlocal returns into lifecycle/action outcomes. Return composite objects when a routine produces several values or decisions. Game behavior uses ordinary generator control flow and direct calls. Structured content and meaningful outcomes use typed records and unions. Never route behavior through original addresses, byte cursors or yielded command records.

The browser imports `BadstrGame` from `src/game/controller.ts`. Game routines live in `src/game/`; `BrowserGame` in `src/game.ts` owns the page, keyboard, monotonic clock, Canvas and native Web Audio. `index.html` creates and initializes it directly; do not restore `src/browser.ts`, `src/browser/` or `src/formats/`. Artwork imports and format helpers belong to `src/resources.ts`. Its generated artwork section is the only part extraction replaces. Do not split these back into forwarding adapter classes. Scene composition, rasterization, sprite decoding and display conversion have separate responsibilities under `src/game/rendering/`. `GameComponents` assembles classes that own their values and behavior. Entity, sound-track, background, player and high-score state uses composite domain records. Original formats and alias correspondence live exclusively in `tools/verification/data-codecs/` and test fixtures; see `docs/components.md`. Do not reintroduce byte-backed field views or a shared mutable state buffer. Preserve observable alias effects explicitly; the old shared-byte representation is not a permanent architecture requirement. Identified actor classes, spawn presets, animation records and sprite folders use the character/object names in `docs/actor-identities.md`. Original numeric content IDs and animation order remain stable; preserve blank frames. Use neutral domain names when meaning is uncertain; do not invent confidence or restore original-address identifiers.

## Immutable originals

Upstream: https://github.com/pavkam/EC1841/tree/main/C/Games/BADSTR at revision `cd4d2f42074f247d6f8e3da1a5148f0faab960d9`.

Seven original files remain in `game/`: `badst.doc`, `badstr.exe`, `brchr.bin`, `brnib.dat`, `mindscap.pic`, `newmat.dat`, `title.pic`. The optional imported DOS launcher `badst.bat` was removed from the workspace. Its expected hash remains recorded. Never modify the originals; run writing DOS tools from disposable copies. Keep extracted assets, analysis and generated derivatives outside `game/`.

Executable SHA-256: `8ac5b2f6a82de59ea939eda9a86454f060236d2d2c74d13bd8439d830577611b`.

## Evidence and maps

Start with `docs/README.md`, `docs/functions.md`, `docs/globals.md`, `docs/typescript-architecture.md` and `docs/native-translation.md`.

- `decompiled/program.json` retains the central Ghidra export and instruction evidence. `tools/original_routine.py` displays retired assembly on demand using the analysis Python environment.
- `analysis/ports.json` preserves original names, contracts, ranges and hashes. Its `typescript`, `source`, `disposition` and `migration_notes` fields describe the current implementation. Original register contracts are historical evidence, not production signatures.
- `analysis/typescript-call-graph.json` records actual TypeScript signatures, original entry correspondence and calls resolved by the TypeScript checker. Typed service/interface edges remain explicit.
- `analysis/typescript-interfaces.json` and `analysis/semantic-liveness.json` are original machine-interface research, not runtime interfaces.
- `analysis/entity-opcodes.json` and `analysis/stage-opcodes.json` record original game-data commands. Verify interpretations against original bytes and consumers.
- Hand-written subsystem notes describe original assembly. Keep static evidence, original-instruction experiments and production equivalence distinct.

Read assembly alongside inferred C. Inferred void signatures can erase important return-register assignments. Trace what callers actually consume, which conditions remain live and which apparent outputs are overwritten. Use ordinary numbers for counts, positions and durations. Retain packed arithmetic when decoding actual asset formats or meaningful control sets. Simplify assembler bookkeeping rather than maintaining partial-byte writes, synthetic flags or obsolete scratch. Document intentional behavior changes and preserve the evidence needed to understand them.

Every original entry needs an honest disposition: translated, merged, split, eliminated, platform adapter, or outside the browser profile. Do not add dummy functions for empty hooks, save/restore helpers or excluded devices. Explain the correspondence instead.

## Work and verify

Code understood functions now. Typed placeholders are allowed during investigation, must fail explicitly when reached, and remain incomplete until resolved. Never fill missing behavior with plausible gameplay. Replace old names and retire redundant per-routine source/pages after their behavior has moved into tested TypeScript; retain central original evidence.

```sh
npm run check
npm test
npm run test:scenes
npm run test:original
python3 tools/analyze.py --catalogue-only
```

`npm test` builds production and the isolated test oracle, then checks architecture, domain routine equivalence, game state/video, lifecycle, resource handling and browser audio primitives. `test:scenes` covers production game paths. `test:original` checks the reference itself against unchanged original instructions; it does not measure production translation coverage.

`tools/build_reference.py` rebuilds the oracle exclusively in ignored `.analysis/abi-reference/` from the original bytes and frozen support in `tools/verification/reference-template/`. Its CPU model is test-only. Do not import it into production or restore generated CPU routines under `src/`. `tools/native_generate.py` is only a reference generator and must write inside `.analysis/`.

Regenerate current production maps with `node tools/semantic_catalogue.mjs`. Full `tools/analyze.py` requires Ghidra 12.1.4 and JDK 21 and replaces the generated Ghidra project; preserve manual research separately. The catalogue-only path reuses central evidence and verifies original hashes, call/dispatch evidence and documentation links.

## Platform boundary and completion

Canvas presents original packed CGA output or the independently translated EGA color-index output at its logical resolution. Keep original rendering algorithms, assets and palette decisions. Browser audio accepts frequency, noise duration or silence and uses native Web Audio. Math.random supplies randomness; no production seed or LFSR is required. Time uses monotonic numbers without byte/word wrapping. Exact random sequences, DOS gate waveforms and counter overflow are deliberately retired. Browser services must not invent game logic.

The supported browser profiles are CGA and EGA mode 0Dh, keyboard controls and PC speaker. EGA must use the original EGA tile/span/copy/scroll routines and palette; never recolor a CGA image as a substitute. Original Tandy, joystick, disk/media verification and DOS allocation/vector services have explicit dispositions in `docs/platform-profiles.md`. Do not describe them as translated browser gameplay or silently claim their hardware fidelity.

Inject deterministic random sources in tests when comparing unchanged gameplay and drawing to the original. Keep the historical random generator exclusively in test fixtures. Test native randomness bounds, audio requests, timing and browser lifecycle separately; do not claim DOS audio or random-sequence equivalence. A screenshot or playable game is not proof of faithful translation. Record tested scope, excluded hardware and timing limits honestly; no test suite establishes every possible path. The user explicitly authorized native randomness, simpler browser services and removal of implementation compatibility. Broader gameplay changes still need a concrete reason.

## Code quality

Run `npm run verify` after changes. ESLint and Prettier are required, with zero warnings. Use braces for every control-flow body and blank lines between logical blocks. Keep explicit return types, type-only imports, meaningful union results and explanatory comments. Never silence unsafe typing or promise handling to get a clean lint run.

Use named constants and literal unions for established rules, commands, modes and sentinels. Keep buffer indices only at actual image/storage boundaries; name them only when their meanings are supported by evidence. Extend the no-magic-numbers rule to each cleaned subsystem. See `docs/code-quality.md` for the migration order and remaining scope.

Do not add new byte-array facades to the domain API. Move consumers to structured objects, keep historical codecs outside production, represent alias effects directly, then delete the replaced packed fields and helpers. Preserve original behavior, not assembler-era structure.

## Runtime source data

The browser must not fetch the EXE or original-file paths. Keep animation data, music, tables and defaults as named TypeScript definitions under `src/data/`; authored level scripts and native actor behavior belong to their owning classes under `src/game/levels/` and `src/game/actors/`, using structured records and discriminated unions where formats have structure. Image source data belongs in real BMP assets under `assets/graphics/`, imported and embedded by the application bundler. Non-image records belong in typed constants; base64 is acceptable when their structure is not yet decoded. Do not restore derived `.bin` banks or disguise image bytes as constants/base64 dumps. `assets/graphics/` contains separate sprite frames, city patterns, text glyphs and interface pieces. Do not restore sprite sheets, atlas rectangles, sprite row-width maps or RLE-bank reconstruction. Bitmap headers supply image dimensions. `src/data/artwork.ts` owns counts and remaining intro/level colors/layouts. Sprite rendering reads image pixels directly; tile rasterizers read individual pattern images. Only the opening screens retain a format adapter. Keep animation frame IDs and level tile IDs: these describe game content rather than an atlas. Normal builds do not read `game/`. Re-extraction is explicit with `npm run extract:data` after a build. See `docs/data.md` for the remaining encoding boundary. Preserve verified gameplay-relevant exceptional values as documented constants; do not restore executable ranges to make a lookup work.
