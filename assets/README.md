# Bundled artwork

`graphics/` contains 476 individual BMP images extracted from the verified originals: city patterns, glyphs, interface pieces, sprite frames and two opening screens. Normal builds embed these images directly in the application bundle; they do not read `game/`.

Sprite folders use the [identified actor and object names](../docs/actor-identities.md). Player frames are `sprites/player/player-00.bmp` through `player-32.bmp`; other actors use local frame numbers or descriptive piece names. Blank animation frames remain present. Renaming does not change image bytes or frame order.

`npm run extract:data` explicitly regenerates the same named assets after a build. See [runtime data](../docs/data.md) for provenance and verification.
