# Adapters for the recorded numbering

What is left of the adapters that read the game in the recordings' numbering. Each file starts with a comment
saying what it maps:

- `cue-numbers.mjs`, `cue-priorities.mjs`, `ladder-rungs.mjs`, `recorded-sound.mjs`, `legacy-names.mjs`: the
  sound cues by their recorded numbers (worked on with the sound code).
- `game-colours.mjs`: the colours of a picture as the recorded palette numbers them.
- `kind-numbers.mjs`, `hit-numbers.mjs`: kinds and hits by recorded number.
- `pose-numbers.mjs`, `pose-order.mjs`, `pose-stand-ins.mjs`, `recorded-variants.mjs`: poses and artwork
  variants by recorded number.
- `prop-doubled-lines.mjs`: the prop's doubled-line flag.

A harness that plays or probes the game (`play-stage.mjs`, `street-game-fixture.mjs`, the traces and probes)
stays in `tests/adapters/`.
