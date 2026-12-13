# Bundled artwork

The five streets have separate CGA and EGA panoramas. Checkpoint patches and source rectangles are documented in the [street artwork guide](../tools/artwork/README.md). The browser also embeds 221 BMPs for glyphs, interface marks, actor frames, the monochrome splash and both title pictures. Frame order and empty frames affect animation and must be preserved.

The [evidence snapshot](https://github.com/pavkam/bad-street-remade/tree/dos-verification-v1) contains the original artwork, its extraction tools and the actor identification notes. Run `npm run extract:data` there after building that checkout to reproduce the BMPs.

To check hit-response timing on the original, run `node tools/artwork/verify-street-cues.mjs --archive ../bad-street-remade-evidence` against the prepared evidence checkout. The probe arms a response during each scenery check and records groups of four bound-100 draws, their world column, and the end hold for each reachable entry.
