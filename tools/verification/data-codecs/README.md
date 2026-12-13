# Offline original-format support

These frozen codecs and definitions preserve the former 64 KiB comparison layout. They are evidence and test support, not runtime data. `npm run build:test-data` compiles them into ignored `.analysis/test-data-codecs/` for original-instruction comparisons.

Production owns native records and direct references under `src/data/` and `src/game/`. Do not import these codecs into `src/`, restore an `OriginalAssetImage` facade, or regenerate address-bearing production definitions. `tests/native-fixture.mjs` projects current native values into this historical layout, including renamed fields and direct program/music references. New native behavior should be tested against its domain contract; original equivalence tests should use valid original content and actual raster buffers.

`analysis/native-data-origins.json` maps native record identities to source evidence. `tools/extract-native-programs.mjs` reads the unchanged executable and emits direct references and typed music events. The old address-emitting extractors have been retired. Hand-maintained semantic tables, text layouts and defaults remain reviewed source.
