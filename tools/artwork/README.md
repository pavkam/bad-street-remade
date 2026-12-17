# Grey stoops (streets 1 and 6) artwork

This is the record of how the original's pictures became the shipped ones. No check runs it any more: the streets are repainted, and `verify-street-one.mjs` fails as soon as this one is.

The two 928 × 168 PNGs are the complete street in displayed CGA and EGA colors. Edit them directly in an image editor. The 32 × 24 checkpoint PNGs replace a section of the lower edge at panorama coordinates (320, 144). All four files are opaque, lossless RGB. Their combined size at this revision is 25,907 bytes. Decoding both complete streets and both patches to RGBA takes 1,253,376 bytes.

[The original manifest](../../tests/assets/original-panoramas/grey-stoops.json) uses original display pixels. The panorama begins at world x = 0 and display y = 32. A full viewport at world column `c` uses source x = `8 * c - 320`, width 320 and height 168. The last crop spans [608, 928). During entry, new strips appear on the right while the previous presentation scrolls out on the left, including the stage label. Capture the previous playfield at entry to reproduce that transition. The opening prefill advances from 0 to 40 and the checkpoint prefill advances from 40 to 80.

## Reproduce offline

Prepare a disposable checkout of `dos-verification-v1` at commit `30da342def0e045a49adff4ea7f76b03e1b8fe8d`. In that checkout, install its locked dependencies with `npm ci` and run `npm run build:reference` (Python 3.12 is supported). This generates the archived instruction runner from the executable. In the artwork checkout, install the locked Node dependencies once. With both prepared, these commands run without network access.

```sh
node tools/artwork/verify-street-one.mjs --archive ../bad-street-remade-evidence
```

The verifier checks the tag, revision, archived scene helpers, generated instruction runner and all seven original file hashes. It only reads the evidence checkout. The game reads its original resources into isolated memory for each pass. There are no browser runtime imports. Pass `--bake` to rebuild the four PNGs from the original underlay and verify the results against the checked recordings. Pass `--record PATH` to export new measurements for review. Normal verification compares against [the archived observations](street-one-observations.json).

## What the original displayed

The sweep starts from the original menu and stage setup, selecting variant 1 or 6 and the opening or saved checkpoint. At 1DB1h it samples the completed original scene. The first 40 frames are the ordinary prefill with its actors, labels and HUD. After prefill, the harness extends the loop bound and requests one camera unit per frame. This isolates the camera from encounter input while the original stream interpreter, scene bands, actor drawing and video copies still run. The stream sets its end gate at 116. The sweep records two further frames with the gate held. The measurements cover 650 opening and 330 checkpoint frames per variant and profile, 3,920 in total.

- **Crops and phases.** The verifier reads the original underlay through its rolling scanline directory and compares every displayed-color pixel, including covered ones, against a crop decoded from the PNGs. It also compares every exposed pixel against the independent original video banks. The original displays the same passive crop through phases 7 to 0. It moves eight pixels when the world column advances. This includes the prefill seams, both field edges, scanline compaction and the last held crop.
- **Checkpoint fence pattern.** The logical primary or overlay planes differ at playable columns 80–86. Exactly 200 displayed pixels differ between the two strips. They lie at x = 320–351 and y = 149–167 within the artwork. The patch changes the visible portion at 80–83. The first shared playable crop is column 84 in both profiles and variants. The checkpoint patch fills the omitted fence markings with their original solid background color.
- **Actors.** Two additional original executions replace only the sprite inks in private memory. The difference between low and high diagnostic inks identifies the exact covered pixels through clipping, holes, overlap, cache restore and display copies. This includes clipped shapes at both edges and normal inks matching the street. Every exposed output pixel must match the projected street. The complete unmodified frame sequence and the exact coverage masks also have independent digests.
- **Glyph 255.** The independent lookup at 989Fh (CGA) or A2C6h (EGA) reads the eight live glyph-255 bytes at D7F8h–D7FFh on display rows 24–31. Inverting just those returned pattern bytes in a fourth pass leaves the displayed RGB unchanged on these eight sweeps. This live lookup remains a compositor input. City tile 255 belongs to the separate city pattern bank. The street images contain only display rows 32–199.

A frame digest hashes row-major displayed RGBI color numbers, one byte per pixel. The EGA path uses the original BIOS palette, so equivalent visible colors hash equally. CGA reads 80 bytes per scanline from the two visible banks with their actual palette selection. The coverage digest hashes row-major 0/1 values in the 320 × 168 playfield. The full-game replay and timing checks remain separate from this controlled camera sweep.

## Other streets

`tests/assets/original-panoramas/brick-rowhouses.json` through `poster-walls.json` describe the other four streets, shared by their paired level variants. Each image uses display pixels and both graphics modes have their own PNG. An entry supplies a patch only when its displayed scenery differs from the opening. The last checkpoint on street five replaces a 728 × 112 region from x=1056, and ends at column 223. The opening reaches 233. The green street for levels three and eight can share its opening image at both checkpoints even though its underlying DOS tile planes differ.

From a prepared evidence checkout, run `node tests/replays/original-camera.mjs --archive ../bad-street-remade-evidence --check-art` to compare the checked-in images with original underlays. Use `--bake-art` to regenerate the four additional image sets. The recorder compares every retained scanline against the preceding viewport, checks the new right-hand strip, and verifies that the two variants really do share all available pixels at every entry. The normal camera check also compares the full original presentations, with actors, masks, HUD, and hit shake.

For a full phase sweep, build this checkout and add `--every-phase --check-art` to the original camera command. After entry prefill the original advances one pixel per update to the street end. The candidate repeats the same schedule and compares every full presentation and motion interval to that new original run.

## The original's artwork and hit responses

The [evidence snapshot](https://github.com/pavkam/bad-street-remade/tree/dos-verification-v1) contains the original artwork (as BMPs), its extraction tools and the actor identification notes; `npm run extract:data` there, after building that checkout, reproduces the BMPs. The shipped pictures are PNGs made from them ([assets/README.md](../../assets/README.md)).

To check hit-response timing on the original, run `node tools/artwork/verify-street-cues.mjs --archive ../bad-street-remade-evidence` against the prepared evidence checkout. The probe arms a response during each scenery check and records groups of four bound-100 draws, their world column, and the end hold for each reachable entry.
