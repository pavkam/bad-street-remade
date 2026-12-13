# Native services and drawing

The game keeps its original content, rules and separate CGA/EGA artwork paths. The current rewrite deliberately removes DOS implementation compatibility where JavaScript has a clearer equivalent.

[BrowserGame](../src/game.ts) owns the page, listeners, held keys, Canvas, timers, embedded artwork initialization and Web Audio. It assembles a new controller per session and releases keys, timers, noise and audio before restart. Disposing aborts listeners and releases session resources. Artwork is embedded in the bundle. `index.html` directly creates and initializes this owner; there are no forwarding platform classes or speaker worklet.

| Concern        | Current implementation                                                                                                 |
| -------------- | ---------------------------------------------------------------------------------------------------------------------- |
| Random choices | `Math.floor(Math.random() * bound)`, with injectable `RandomInteger` for deterministic tests. No runtime seed or LFSR. |
| Tones          | The mixer returns a named voice/frequency result and requests hertz. A native square oscillator produces the tone.     |
| Noise          | An 80 ms buffer of 75 irregular pulses retains the impact body without cycle-timed gates.                              |
| Time           | Monotonic numeric ticks at 18 Hz, with no byte/word wrap. Zero waits finish immediately; large pauses are bounded.     |
| Recovery       | A saved position and positive remaining-tick count replace split coordinates and an encoded negative counter.          |
| Entity states  | `Facing`, `ActionMode`, native pose/reaction unions and named motion/frame sentinels replace reviewed numeric states.  |

## Drawing flow

- [scene](../src/game/rendering/scene) composes entities, bands, clip rectangles and frame updates.
- [sprites](../src/game/rendering/sprites) decodes artwork into typed spans.
- [raster](../src/game/rendering/raster) draws spans and tiles into packed CGA or indexed EGA buffers.
- [display](../src/game/rendering/display.ts) converts those buffers to RGBA without DOM or game-state dependencies.
- BrowserGame presents the pixels. It reuses ImageData and the RGBA array until dimensions change.

Bit operations remain appropriate for actual packed artwork, simultaneous control buttons and raster masks. They are not needed to assign the two halves of an ordinary number. Entity operations now cache the record they work on, and reviewed paired coordinate/pitch writes become single assignments.

## Verification and remaining work

[Native service tests](../tests/native-services.test.mjs) verify random bounds, monotonic timing, frequency requests and recovery. [Browser tests](../tests/browser-game.test.mjs) verify damaged embedded artwork, input release, both display profiles, pixel reuse, audio cleanup and restart. Existing differential tests still compare unchanged gameplay, rasterizers and soundtrack sequencing with the isolated original reference. Scene fixtures explicitly inject the historical random stream; those comparisons do not establish identical random gameplay in the default browser.

Original-format codecs now exist exclusively in offline verification tooling. Actions, stages, music, text and backgrounds use native references, records or local array indices. Some motion calculations, renderer flags, BCD score groups and instrument parameters remain packed. Each needs its consumers understood before further replacement. Impact noise and voice refresh timing are described in [sound analysis](analysis/timing-sound.md). Exact random sequences, electrical DOS waveforms and counter overflow are deliberately outside the production contract; no compatibility aliases are retained for their old APIs.
