# Tests

`*.test.mjs` files are the suites. Everything else is support, grouped by what it serves:

- `adapters/`: shared test adapters. Each maps current game state back to the representation the pinned fixtures were recorded in (`session-probe.mjs`, `recorded/recorded-entity.mjs` (the recorded-name adapters are in [`recorded/`](adapters/recorded/README.md)), `artwork.mjs`, `ega-registers.mjs`), or is a harness several suites share (`street-fixture.mjs`, `street-game-fixture.mjs`, `actor-native-fixture.mjs`).
- `adapters/stand-in-artwork.mjs`: the shipped pictures' names and sizes with made-up pixels. Every test of the drawing uses it, so a repaint of the game breaks none.
- `pins/<fixture>/`: the capture and scenario modules for one pinned fixture in `fixtures/`. `node tests/pins/print.mjs <fixture>` prints what the pin's capture finds today; the fixtures were recorded from earlier code, so never re-record one to make a test pass.
- `fixtures/`: pinned expectation data. Never edited or regenerated.
- `replays/`: controller replay tapes and their recorded observations (pixels, state and random requests from the original; clock, presentations and speaker requests from the tag's controller); [adding a tape](../tools/reference/observations/README.md#adding-a-tape).
- `audio-cues/`, `browser-e2e/`: the cue comparison and the Chromium suite.

A pin is three files: `tests/<name>.test.mjs` (compares the capture with the fixture), `pins/<name>/<name>-capture.mjs` (plays the game and returns what it did) and `fixtures/<name>.json` (what the earlier code did). Add its name to the table in `pins/print.mjs`. When the game now names or stores something the fixture holds differently, the test maps it back with an adapter in `adapters/` (`adapters/recorded/` for recorded numbers and names); the fixture stays as it is.

Each support module starts with a comment naming the fixture it serves.
