# Individual artwork assets

Every sprite, city tile, text glyph and interface mark is a separate indexed BMP. The application imports and bundles these images directly. There is no sprite sheet, atlas-coordinate table, row-width table or compressed sprite-bank reconstruction.

| Directory/image                             | Contents                                                                                                      | Count |
| ------------------------------------------- | ------------------------------------------------------------------------------------------------------------- | ----- |
| [sprites](../assets/graphics/sprites)       | One complete image per animation frame, grouped by the original entity role; the player has its own directory | 142   |
| [city](../assets/graphics/city)             | Individual four-color background patterns                                                                     | 256   |
| [glyphs](../assets/graphics/glyphs)         | Blank, digits 0–9 and uppercase A–Z, named by character                                                       | 37    |
| [interface](../assets/graphics/interface)   | Stamina/life pieces and other symbols or logo fragments                                                       | 39    |
| [splash.bmp](../assets/graphics/splash.bmp) | Complete opening splash                                                                                       | 1     |
| [intro.bmp](../assets/graphics/intro.bmp)   | Complete intro pixel image                                                                                    | 1     |

The old `font.bmp` was mislabeled. Its original source contains 256 city patterns followed by 76 monochrome text/interface patterns. Those two parts also use different pixel encodings: city patterns have four selectors in horizontal pairs; glyphs and interface marks are ordinary eight-pixel monochrome masks. They are now decoded separately. Unidentified symbols retain neutral names rather than guessed meanings.

Sprite canvas dimensions come from each BMP's header. Transparent padding stays inside that image so mirroring and anchoring need no extra offset table. Palette index zero is transparent. The remaining image order selects frames used by game animation definitions; level tile IDs likewise describe the layout of the city. These are game content, not atlas lookup tables.

## Rendering

[Generated static imports](../src/resources.ts) embed all 476 BMPs as data URLs through the existing application bundler. Startup needs no separate artwork requests. [The BMP reader](../src/resources.ts) validates image structure and preserves palette indices.

[SpriteRenderer](../src/game/rendering/sprites/renderer.ts) reads each sprite's pixels directly, applies clipping, mirroring and vertical scaling, and sends visible runs to the CGA/EGA span painters. It never rebuilds or decodes DOS RLE records. [EntityFrames](../src/game/entities/frames.ts) selects the image for each active entity; the old packed entity-tile cache, copies and layout tables have been retired.

[SceneRenderer](../src/game/rendering/scene/renderer.ts) reads city/glyph rows from individual images when the existing tile rasterizers request their patterns. It does not rebuild or store the former mixed image bank. Those rasterizers still use their palette/mask calculations and original pattern-position correspondence. The intro and splash retain a small [screen format adapter](../src/resources.ts); background tile-ID blocks and intro cell colors remain typed level data.

## Extraction and verification

After a build, `npm run extract:data` regenerates the images, static imports and non-image level data from the immutable originals. [The extractor](../tools/extract-artwork.mjs) checks every source artwork file against its recorded upstream Git blob hash. Normal builds use checked-in BMPs and never read the originals.

[Extraction evidence](../analysis/artwork.json) lists the individual files for maintenance and tests. That file list is not loaded by the game. Runtime artwork metadata contains image counts and the remaining intro/level data; sprite dimensions and locations are not duplicated there.

[Artwork tests](../tests/bitmap-artwork.test.mjs) compare every sprite pixel and every mixed-bank pattern against the originals, check monochrome glyph decoding, exercise clipping/mirroring, confirm that image edits reach rendering, and verify that every file is embedded. CGA/EGA scene and lifecycle comparisons still check actual game state and all video pixels. They exclude the retired tile-cache slot and the two score-digit scratch bytes that previously held cache layout pointers; actual player scores and displayed pixels remain checked.
