# Adapters for the recorded fixtures

The pinned fixtures under `tests/fixtures/` were recorded from the original or from earlier shapes of the game, and are never edited or regenerated. When the game changed how it names or stores something (a pose number, a spawn timeout, an artwork variant, an entity field's unit), an adapter here maps today's state back to the recorded representation, so the expectations stay as they were.

Each file starts with a comment saying what it restores. The tests and the pin captures that read them name them in their imports:

- `legacy-names.mjs`, `recorded-selectors.mjs`: the names the authored move, hit and selector tables had.
- `pose-numbers.mjs`, `pose-pictures.mjs`, `recorded-poses.mjs`, `recorded-hurt.mjs`: poses as numbers, pictures and hurt boxes.
- `recorded-restart-points.mjs`: streets with eight restart points and the original's penalty table, for the stage-clock pins that set a checkpoint a street does not have.
- `recorded-spawns.mjs`, `recorded-streets.mjs`, `recorded-variants.mjs`, `recorded-waits.mjs`: spawn timeouts, street definitions, artwork variants and the wait counter as recorded.
- `recorded-entity.mjs`, `recorded-interaction.mjs`, `projected.mjs`: entity records in the original's byte units, interaction ranges and projected positions.

An adapter is only for translating a recording. A harness that plays or probes the game (`play-stage.mjs`, `street-game-fixture.mjs`, the traces and probes) stays in `tests/adapters/`.
