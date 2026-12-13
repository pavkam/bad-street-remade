# TypeScript implementation

The browser imports [BadstrGame](../src/game/controller.ts). All game paths in the supported CGA/EGA keyboard profiles now use ordinary TypeScript. The former generated routine files and CPU runtime have been removed from src/.

Use [the architecture](typescript-architecture.md), [function map](functions.md), [components](../src/game/components.ts), and [resolved TypeScript calls/signatures](../analysis/typescript-call-graph.json). [Platform profiles](platform-profiles.md) explicitly classify the original hardware and DOS routines that have no browser implementation.

Original assembly is available without restoring obsolete source files:

```sh
.analysis/venv/bin/python tools/original_routine.py 0000:474a
```

The assembly and its callers take precedence over inferred C signatures. In this executable, decompiler output can erase moves into a return register when it inferred a void function. Recover the actual consumed result before translating.

```sh
npm run check
npm test
npm run test:original
python3 tools/analyze.py --catalogue-only
```

The first two commands validate production architecture, routine behavior and complete game paths. The third verifies the isolated test oracle against original instructions. See [verification scope](native-translation.md). Generate the current production map alone with `node tools/semantic_catalogue.mjs`.
