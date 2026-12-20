# Tests

The regular suites are the top-level test files and [gameplay](gameplay/). Run `npm run test:gameplay` for [focused motion, combat, street and camera checks](../docs/verifying-gameplay.md). The expectations belong to the rules being tested. Edit the affected case when an intended rule changes.

[Recordings](recordings/) holds the optional historical comparisons of complete presented pictures, actor updates, enemy and player actions, prop movement and encounter schedules. Run `npm run test:recordings` when investigating a difference against those traces. State, clock and sound replays still run in the standard suite.

## Support files

- `adapters/`: shared test adapters: records of the game's state in its own terms (`unit-record.mjs`, `session-probe.mjs`, `artwork.mjs`) and harnesses several suites share (`street-fixture.mjs`, `street-game-fixture.mjs`, `actor-native-fixture.mjs`). What still reads the recordings' numbering is in [`recorded/`](adapters/recorded/README.md).
- `adapters/stand-in-artwork.mjs`: the shipped pictures' names and sizes with made-up pixels. Use these for isolated drawing and layout checks. Motion tests inspect the real sprite silhouettes. Chromium checks the shipped pictures.
- `pins/<fixture>/`: the capture and scenario modules for one pinned fixture in `fixtures/`. `tools/baseline/write-baseline.mjs --replace` writes every fixture from its capture; never re-record one to make a test pass.
- `fixtures/`: pinned expectation data. Never edited or regenerated.
- `replays/`: controller replay tapes, the random draws they are fed (`random.json`) and the game's baselines (`baseline.json` for the tapes, `camera-baseline.json` for the camera; the screens' baselines are in `fixtures/`), all written by `tools/baseline/write-baseline.mjs`.
- `audio-cues/`, `browser-e2e/`: the cue comparison and the Chromium suite.

A pin is three files: a test in this directory or `recordings/` (compares the capture with the fixture), `pins/<name>/<name>-capture.mjs` (plays the game and returns what it did) and `fixtures/<name>.json` (what the earlier code did). Add it to the list of pins in `tools/baseline/write-baseline.mjs`, which writes each fixture as the whole output of its capture. A fixture changes only for an approved change of play, in its own commit, through that writer.

Each support module starts with a comment naming the fixture it serves.
