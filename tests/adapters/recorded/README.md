# Adapters for the recorded numbering

What is left of the adapters that read the game in the recordings' numbering. Each file starts with a comment
saying what it maps:

- `names.mjs` and `sprites.mjs` translate current unit names, poses and PNG paths to the
  spellings used in saved rows and image seeds. This keeps the original recordings readable
  when an actor or a picture moves.
- `cue-numbers.mjs`, `cue-priorities.mjs`, `ladder-rungs.mjs`, `recorded-sound.mjs`, `score.mjs`, `legacy-names.mjs`: the
  sound cues by their recorded numbers (worked on with the sound code).
- `kind-numbers.mjs`, `hit-numbers.mjs`: kinds and hits by recorded number.

A harness that plays or probes the game (`play-stage.mjs`, `street-game-fixture.mjs`, the traces and probes)
stays in `tests/adapters/`.
