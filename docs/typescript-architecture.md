# Ordinary TypeScript architecture

The browser runs [BadstrGame](../src/game/controller.ts). It owns game data, entities, rendering buffers, keyboard state and services. Functions use named inputs, locals and typed outputs; there is no register file, CPU flag object, executable address dispatcher or simulated stack.

```mermaid
flowchart TD
  Browser[Browser input, clock, Canvas and speaker] --> Game[BadstrGame]
  Game --> Menu[Title menu and attract demo]
  Game --> Stage[Stage setup and lifecycle]
  Stage --> Spawn[Native level generator]
  Stage --> Actions[Actor classes and command choices]
  Actions --> Script[Native actor generators]
  Script --> Rules[Actor-owned rules and reactions]
  Actions --> Geometry[Movement and collision]
  Stage --> Frame[Scene renderer and frame pacing]
  Frame --> Bands[Background band methods]
  Frame --> Tiles[Tile and sprite workspaces]
  Tiles --> Cga[CGA or EGA output buffers]
  Game --> Sound[Sound track sequencer and voice mixer]
  Cga --> Browser
  Sound --> Browser
```

[Original addresses and current functions](functions.md) preserve correspondence. [Actual TypeScript signatures and resolved calls](../analysis/typescript-call-graph.json) are generated with the TypeScript checker; calls through interfaces are listed as explicit typed service edges. Original call/branch evidence remains in [the static call graph](call-graph.md).

## Meaningful inputs and results

[Slot searches](../src/game/entities/pool.ts) return `SlotSearch`: either `{found: true, slot, status}` or `{found: false}`. Counts return `{active, matching}`. Capacity returns `{available, slot?, occupiedAssets}`. Consumers branch on domain decisions rather than simulated machine conditions.

[Actors](actors.md) call pose and lifecycle methods directly, then yield primitive scheduling signals. Level methods likewise perform spawning and waits themselves. The runner has no game-action dispatcher or request objects. Actor and family methods return booleans, values and composite decisions such as `{height, withinRange}` or `{below, equal}`. Each `GameActor` owns typed action requests, lifecycle selection and suspension; `PlayerActor` owns physical-input selection. Actor-owned reaction predicates select direct behavior functions. No generic callback dispatcher remains. Shared family methods use direct calls and `yield*`; interrupted routines retain their actual generator.

[Lifecycle handling](../src/game/session/players.ts) returns `continue`, `restart-stage`, `attract` or `end-demo`. Original return-address tricks become direct controller branches. Native action transitions return an explicit actor outcome to their caller.

[BackgroundBands](../src/game/rendering/scene/bands.ts) keeps a direct reference to its next rendering phase. [Individual sprite rendering](../src/game/rendering/sprites/renderer.ts) produces typed spans consumed by [drawCgaSpans](../src/game/rendering/raster/cga-spans.ts). Inline rectangle bytes become explicit rectangle arguments. Empty hooks and save/restore helpers disappear because ordinary calls and locals handle their purpose.

## Component ownership and original formats

[GameComponents](../src/game/components.ts) composes classes with independently owned typed values. [The component guide](components.md) describes ownership, categories and explicit alias handling. Entity positions are numbers, native level/actor sequences use generators; players and high scores are records; sound tracks and background columns are lists of records. The former `GameState` byte/word views have been removed.

Original-format codecs live only in [verification tooling](../tools/verification/data-codecs). Production uses [native definitions](data.md), native level/actor classes, typed music arrays and owned image layers. Original addresses are historical evidence, never runtime identifiers. BMP and packed CGA pixels remain actual encoding boundaries; domain state needs no memory facade.

## Reference isolation

The old instruction lowering is regenerated only under `.analysis/abi-reference/` for comparison. [Frozen reference support](../tools/verification/reference-template/README.md) and the unchanged executable make this reproducible. Production imports are checked by [architecture tests](../tests/architecture.test.mjs), including the actual browser bundle dependency graph. [Verification scope](native-translation.md) explains what the comparisons establish.

[Selectable EGA mode](ega.md) uses the original EGA routines with indexed-color buffers; CGA keeps its original packed format. The shared controller and sprite decoding select the drawing backend once per game session.

## Typed source data

[Runtime data](data.md) describes the checked-in stage, entity, input, instrument, music, script and background definitions. Browser construction uses typed defaults, embedded BMPs and decoded artwork metadata; the original executable is used only offline. `GameDefinitions` provides structured records to migrated consumers. Scripts use ordinary control flow, direct methods and scheduling signals; drawing uses owned image and pixel buffers.

## Browser and drawing ownership

[BrowserGame](../src/game.ts) is the single browser owner. It loads artwork, starts a controller per session, handles held-key release, presents reusable pixel buffers and closes session audio/timers. Drawing flows from `scene/` composition through `sprites/` span decoding and `raster/` backends to pure `display.ts` pixel conversion. See [native simplification](simplification.md) for deliberate compatibility changes and remaining format work.
