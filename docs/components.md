# Component ownership

Current actor work: [native actor classes and generator behavior for all 20 kinds](actors.md).

[All ten stage variants use native generator scripts](levels.md). Each `Level` owns typed encounter state; `StageDirector` assembles the active class, and background/lifecycle consumers read that state directly. Original stage-table interpretation and historical field projections are verification-only. The other component boundaries below remain in place.

[BadstrGame](../src/game/controller.ts) creates one [GameComponents](../src/game/components.ts) assembly per run. The assembly constructs the component classes, clones typed defaults and connects input, rendering, sound and lifecycle services. Components call named methods on their dependencies. No global game-state singleton is shared between game instances.

| Category                                             | Classes and owned values                                                                                                                                                                                                                                                                                         |
| ---------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| [Entities](../src/game/entities/pool.ts)             | `ActorRoster` owns per-slot actor instances; each actor owns the authoritative `Entity` record referenced by `EntityPool`. Native behavior, rules and reactions belong to actors. Motion, geometry and frame building retain their existing services.                                                            |
| [Session](../src/game/session/players.ts)            | `PlayerSession` owns the active and alternate `PlayerState`, timer and a discriminated `SessionMode`. `PlayerScore`, `GameHud` and `HighScores` own their corresponding operations.                                                                                                                              |
| [World](../src/game/world/background.ts)             | `BackgroundWorld` owns `BackgroundColumn` and `BackgroundOverlay` records and scrolling. `StageDirector` owns stage-script progress and spawn decisions.                                                                                                                                                         |
| [Rendering](../src/game/rendering/scene/renderer.ts) | `SceneRenderer` owns bitmap references, primary/overlay tile planes, pattern access, clip/dirty rectangles, `EntityRenderView`, region and palette workspaces. SceneSetup owns the opening/title layers. Band continuation, frame composition, CGA/EGA drawing and sprite image rendering have separate classes. |
| [Audio](../src/game/audio/tracks.ts)                 | `GameAudio` owns six `SoundTrack` records, three `SynthVoice` output records, three `SpeakerVoice` cache records and sequence state. `SpeakerMixer` translates their output to the speaker adapter.                                                                                                              |
| [Input](../src/game/input/controls.ts)               | `GameInput` owns controls and fire history. `GameKeyboard` owns its buffered key queue and keyboard handling.                                                                                                                                                                                                    |
| [Timing](../src/game/clock.ts)                       | `GameTiming` owns frame and clock counters. A `RandomInteger` function defaults to Math.random; tests can inject a historical stream.                                                                                                                                                                            |

Entity positions, motion rates, pitches and output frequencies are single numeric fields. Actor and level progress lives in native generators; actor reactions hold direct predicates and behavior factories. Separate low/high arrays have been removed. High-score entries contain a score and a three-glyph name. Player switching exchanges complete records and explicitly preserves the original asymmetric progress copy.

## Native records and original evidence

Component values are owned records, with no shared memory image or byte-field views. Actor and stage programs use native generator functions and direct methods that yield primitive scheduling signals. Music uses command/event arrays. Backgrounds use typed layouts and column definitions; text uses named cell layouts. [Runtime data](data.md) describes the modules.

Observable shared effects are explicit: startup resets named fields, interaction rules return damage directly and reward rules update the named chance threshold, instrument volumes belong to audio, and the renderer owns its calculation workspace. Original pointer scratch and unused saved destination halves are removed. Auxiliary searches inspect the seven real columns.

[The original component codec](../tools/verification/data-codecs/original-components.ts) and [test projection](../tests/native-fixture.mjs) translate native state for verification only. [Component layout](../analysis/component-layout.json) records historical offset correspondence. These files are absent from browser dependencies.

BCD scores, glyph IDs, simultaneous control bits and packed CGA pixels retain their actual data meaning. They do not represent entity/player records through raw memory.

## Verification

The same original-instruction comparisons cover CGA and EGA, all ten stage variants, 600 gameplay frames and 440 death/stage-transition frames per profile, high-score editing and attract exits. Sound sequencing and rasterizers have their own comparisons. Native audio requests, random bounds, clocks and browser lifetime have separate tests. Historical random streams are injected only for scoped original comparisons. Component checks additionally verify independent instances and player-record exchange. Test-only compatibility fixtures expose the former call/storage interfaces to the unchanged oracle; production never imports them.

Run `npm run verify` to check strict TypeScript, lint, formatting, behavior, original hashes, provenance and documentation links. See [verification scope](native-translation.md) for coverage limits.

Runtime definitions and initial values now come from [typed data modules](data.md). The browser never loads the executable. All script, music, text and background consumers use native records or indices within their own buffers.

The browser is assembled once through [BrowserGame](../src/game.ts), which owns the page and browser resources for each session. Entities use `Facing` and `ActionMode`, native pose and reaction unions, and boolean movement direction; recovery is `{x, ticksRemaining}`. These are domain values, not packed byte views. See [simplification](simplification.md).
