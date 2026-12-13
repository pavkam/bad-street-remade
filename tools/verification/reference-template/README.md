# Verification reference only

This folder contains the frozen support for the old instruction-effect reference. `tools/build_reference.py` combines it with routines generated from the unchanged executable into ignored `.analysis/abi-reference/`. The browser and production exports cannot import this reference; `tests/architecture.test.mjs` checks that separation.

These files preserve a reproducible comparison oracle while the actual game uses ordinary TypeScript methods, domain parameters, typed results and Canvas/audio adapters. They are not a fallback game runtime. Original-instruction comparisons with Unicorn certify this oracle separately from the domain implementation's gameplay/state/video comparisons.
