# Artwork and rendering ownership

The former DOS resource loaders and `GameResources` are removed. [src/resources.ts](../src/resources.ts) now owns static BMP imports, bitmap decoding, artwork contracts and the existing opening-image adapter. Extraction updates only its marked artwork section, preserving the handwritten decoding functions. Artwork is embedded as BMP imports, decoded and validated by [BrowserGame](../src/game.ts) before a session starts. [GameArtwork](../src/resources.ts) describes that decoded content; it contains no original filenames or resource IDs.

[SceneRenderer](../src/game/rendering/scene/renderer.ts) owns mutable primary/overlay tile planes, bitmap references and row access used by both CGA and EGA. The glyph-255 edge-mask rows still read the live shared tile plane. City and glyph pixels remain independent images. Moving ownership does not change palette, mask, clipping or rasterization algorithms.

[SceneSetup](../src/game/rendering/scene/setup.ts) owns title patterns, cells, colors and background. Its initialization method copies the existing packed opening-image adapter into those layers. The adapter is an actual image-format boundary, not a game-state memory facade.

[Startup](../src/game/controller.ts) presents the bundled splash directly, initializes the title before its original display/wait, and assigns city/glyph images before entering the menu loop. Loading no longer pretends to read files, build filenames, interpret numeric IDs or await missing-file keys. Missing or damaged bundled images fail at browser initialization. Those DOS failure paths are deliberately retired from the browser profile.

[The old loader](../tools/verification/data-codecs/resource-reference.ts), [resource table](../tools/verification/data-codecs/resource-artwork.ts) and [startup](../tools/verification/data-codecs/resource-startup.ts) are frozen offline evidence. The original-memory projection exposes historical resource names only inside tests, forwarding tile/title fields to their new owners. It is absent from browser dependencies.

[Startup comparisons](../tests/resource-startup.test.mjs) run the unchanged engine with frozen versus direct artwork initialization in CGA/EGA through death/restart, alternating players and a stage transition. They compare every full opening/game frame and tick, projected semantic state, lifecycle boundaries, random calls and timed sound requests. [Ownership checks](../tests/resources.test.mjs) verify isolated mutable planes, title copies and the live edge mask. Existing bitmap, browser-failure, raster, actor, level and original-scene checks remain.

`index.html` constructs [BrowserGame](../src/game.ts) directly. There is no `browser.ts` forwarding entry, `browser/` source folder or `formats/` source folder. The build embeds the same images in the browser bundle and the importable resource module used by offline tools; the page loads only the browser bundle.

The original ownership migration’s before/accepted checkpoints are under `.analysis/resources-removal-2026-10-19`. [Verification](verification/artwork-ownership.json) records the final source/artwork hashes and tested scope. These comparisons do not establish every possible playthrough, electrical sound waveform or hardware timing identity.
