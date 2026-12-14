# BADSTR project instructions

Reconstruct Bad Street Brawler faithfully in TypeScript. The original DOS game establishes the controls, rules, artwork, music and progression. Use browser and language facilities for input, presentation, audio, randomness, timing and resource ownership.

## Change one component at a time

A previous wholesale actor, level and Canvas rewrite regressed colours, level openings, death, exclusive drops and audio. Keep a recoverable Git checkpoint for every accepted change. Before replacing a component, record its behavior on the affected game paths. Compare the same inputs, random choices and clock in both profiles. Check complete displayed frames, game state transitions and the order and timing of sound requests. Run the working game or browser replays for browser-facing changes. A passing unit suite alone is insufficient.

Preserve update order, facing at refresh, linked follow-ups, suspended generators, mutually exclusive drops, checkpoint behavior, alternating players and sound sequencing. Trace every consumer before removing storage or arithmetic. Some original aliases affect score, timing or display. Express verified effects as explicit game rules and record their provenance.

## Runtime architecture

- `src/game.ts` owns the page, DOM listeners, Canvas, monotonic clock and native Web Audio. `index.html` constructs it directly. `src/game/controller.ts` runs the game session.
- Level definitions own progression, time limits, background layouts and palettes. Author level encounters as stage-specific TypeScript generators in `src/scenarios/` as their original routes are verified. `StageDirector` assembles levels and consumers use `getLevelDefinition`.
- Actor classes own action selection, request policy, lifecycle, reactions and suspension. Family classes implement shared behavior. Preserve descending actor order and the same entity record across actors, movement, geometry and drawing.
- Scripts perform effects in methods and yield primitive scheduling signals. Keep same-update continuation, next-update pauses, wave replies, cancellation and resumption timing.
- Use direct named calls, local variables, meaningful domain parameters and typed results. Keep original registers, numeric continuations, byte streams and shared machine state outside the browser runtime.
- Use the authored street panoramas and checkpoint patches for scrolling. Preserve the verified CGA and EGA colors, entry transitions, occlusion, hit displacement and end gates. Keep the shared glyph-255 edge mask. Both profiles draw into one 320 × 200 picture of palette indices (CGA 0 to 3, EGA 0 to 15); CGA dithering and the EGA sprite colours are explicit pixel rules applied while drawing, and the presenter only maps indices to RGBA. Packed CGA banks and EGA planes belong in test adapters, not in `src/`. Render sprites from their individual BMP pixels and preserve blank animation frames.
- `src/resources.ts` owns embedded BMP imports and decoding. Browser builds use the images in `assets/graphics/`, cues and instruments in `assets/music/`, and typed content under `src/data/` and `src/scenarios/`. Retain checked content IDs and verified exceptional values. The screen font is one authored sheet, `assets/graphics/font.bmp`, with named tile codes in `src/data/font.ts`. Sprite banks, other atlases, executable reads, resource IDs and DOS error paths have no place in the browser bundle.
- Use `Math.random` for production randomness, monotonic numeric time and native Web Audio frequency/noise/silence requests. Inject deterministic values in comparisons. Keep hardware emulation and hardware-specific test representations confined to the historical reference.

## Verification and original evidence

Run `npm run verify` after changes. ESLint and Prettier must report zero problems. Use braces for every control-flow body, explicit return types, type-only imports, named rules and explanatory comments for verified exceptional behavior.

Run `npm run test:e2e:browser` for browser changes. The test runner needs Playwright Chromium installed with `npx playwright install chromium --only-shell`. Run `npm run verify:reference` for changes to gameplay, rendering, sound, timing or original correspondence. See the [project README](README.md) for test scope, replay provenance and setup.

The Git tag `dos-verification-v1` holds the decompilation research and its complete workflow, including the seven unmodified original files, routine maps, test-only oracle, extraction tools and their historical instructions. Verify original hashes before using research inputs. Run any writing DOS tools only on disposable copies. Keep new analysis outputs outside the production tree. When extending the original comparison, retain existing checkpoints and make the new evidence revision explicit.

Keep EGA and CGA compatibility claims specific to tested paths. Exact DOS random sequences, counter overflow, analog waveforms, Tandy, joystick and DOS services are outside the browser profile.
