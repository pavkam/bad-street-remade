# BADSTR reverse-engineering guide

Current actor work: [native classes and generator behavior for all 20 actor kinds](actors.md).

Current incremental work: [native encounter scripts for all ten stage variants](levels.md), built on the restored runtime.

The original DOS executable has been decompiled and its supported CGA/EGA keyboard game rebuilt as ordinary TypeScript. The old register/flag runtime and generated continuations have been removed from production. Original C-like decompiler output was inferred source, not the game's original C.

Start with [EGA mode](ega.md), [code quality and state migration](code-quality.md), [architecture](typescript-architecture.md), [the original-to-TypeScript function map](functions.md), [state/global evidence](globals.md), [function meanings](semantics.md) and [verification scope](native-translation.md). [Current signatures and resolved calls](../analysis/typescript-call-graph.json) describe the actual source. [Original call edges](call-graph.md), [indirect transfers](indirect-flow.md), [hardware sites](hardware.md) and [instruction writes](code-writes.md) retain original machine evidence.

| Location                                 | Purpose                                                                  |
| ---------------------------------------- | ------------------------------------------------------------------------ |
| `game/`                                  | Seven immutable original files                                           |
| `src/game/`                              | Domain functions, controller, state and original data formats            |
| `src/data/`                              | Typed definitions, scripts, music and component defaults                 |
| `assets/graphics/`                       | Individual indexed BMP assets embedded by the bundler                    |
| `src/game.ts`                            | BrowserGame owning Canvas, clock, keyboard and audio                     |
| `src/resources.ts`                       | Embedded BMP imports, image decoding and artwork contracts               |
| `analysis/ports.json`                    | Original contracts/ranges/hashes and current implementation dispositions |
| `analysis/typescript-call-graph.json`    | Current TypeScript signatures, calls and address correspondence          |
| `decompiled/program.json`                | Central original instruction and Ghidra evidence                         |
| `decompiled/catalogue.json`              | Original call relationships, memory references and global candidates     |
| `docs/analysis/`                         | Subsystem research describing original assembly interfaces               |
| `.analysis/abi-reference/`               | Regenerated test-only instruction reference; ignored, never shipped      |
| `tools/verification/reference-template/` | Frozen support required to reproduce the test reference                  |

[Executable layout](executable.md), [DOS packing check](packing-check.md), [coverage limits](coverage.md) and [reconstruction workflow](reconstruction.md) explain provenance and boundaries. Replaced per-routine C/assembly/pages stay retired. Inspect an original routine without restoring those files:

```sh
.analysis/venv/bin/python tools/original_routine.py 0000:474a
```

```sh
npm run check
npm test
npm run test:original
python3 tools/analyze.py --catalogue-only
```

Full analysis uses Ghidra 12.1.4, JDK 21 and pinned Python packages, and replaces the generated Ghidra project. Preserve manual research separately. Catalogue-only regeneration reuses central evidence and updates source links. `node tools/semantic_catalogue.mjs` regenerates only production signatures and maps.

- [Component ownership and typed state](components.md) describes the current assembly and original-format boundary.

- [Runtime data and extraction](data.md) explains typed definitions, artwork and the remaining format boundary.

[Native simplification](simplification.md) describes the current browser, rendering and state cleanup.

[Bitmap artwork](artwork.md) describes images, metadata and bundling.
