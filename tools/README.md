# Development tools

Run commands from the repository root. The [package scripts](../package.json) manage the build and select tests. Commands using the same `dist/` directory must run serially.

## Build and play

- `npm start` [builds](build/build.mjs) the game and [serves](build/serve.mjs) the page.
- `npm run lab` adds [Punch Lab](../examples/punch-lab/README.md) through [build-lab.mjs](build/build-lab.mjs). Use `npm run build:lab` to build it without starting the server.
- [Custom pages](../docs/authoring-enemies.md#a-page-of-your-own) use [build-page.mjs](build/build-page.mjs) and [page-bundle.mjs](build/page-bundle.mjs) to include additional streets, families and artwork.

For picture changes see [the asset guide](../assets/README.md). [shipped-artwork.mjs](build/shipped-artwork.mjs) validates the artwork. [indexed-png.mjs](build/indexed-png.mjs) handles indexed PNGs, [picture-pack.mjs](build/picture-pack.mjs) converts pixels to RGBA and [sprite-sizes.mjs](build/sprite-sizes.mjs) provides pose dimensions. [png-import.mjs](build/png-import.mjs) handles direct imports and [picture-folder.mjs](build/picture-folder.mjs) loads a family's own art.

## Motion Studio

```sh
npm run --silent motion -- --list
node tools/motion/index.mjs --unit player --move walk --at 500 --out test-results/walk
```

[Capture](motion/capture.mjs) advances real unit scripts and samples both facings. The [CLI](motion/index.mjs) prints JSON and writes a contact sheet, a timeline and the requested PNG samples. Use `--compare` with a prior output directory or `--viewer` for an offline preview. See the [motion guide](../docs/authoring-units.md) for examples and the [tool tests](../tests/tools/motion.test.mjs) for the output contract.

## The HUD loop

[hud-gif.mjs](hud-gif.mjs) records [the loop in the art direction](../docs/art-direction.md#the-scoreboard-has-teeth) from the built panel. It needs ffmpeg. Run `npm run build`, then `node tools/hud-gif.mjs`.

## The street loop

[streets-webp.mjs](streets-webp.mjs) records [the opening of every street](../docs/art-direction.md#fourteen-bad-neighborhoods) from the built game. It needs ImageMagick and libwebp. Run `npm run build`, then `node tools/streets-webp.mjs`.

## The trailer

[trailer.mjs](trailer.mjs) makes the film and the stills in `docs/media/`. A bot plays the built game with fixed seeds, so a second run gives the same pictures. It needs ImageMagick, libwebp, ffmpeg and Playwright's Chromium. Run `npm run build`, then `node tools/trailer.mjs`.

## Sounds

- `npm run sounds:bake` makes the recording of every effect from its score with [bake.mjs](audio/bake.mjs). [Writing a sound](../src/sounds/README.md#scores-and-recordings) says when to run it.
- `npm run sounds:update` writes the [fingerprints](../src/sounds/README.md#keeping-sounds-as-they-are) of the sounds again after an intended change.
- [balance.mjs](audio/balance.mjs) compares the loudness of each effect with the theme. [percussion-levels.mjs](audio/percussion-levels.mjs) lists the length, level and spectrum of each recording.
- [capture.mjs](audio/capture.mjs) records the theme or one effect to a WAV file, and [pack.mjs](audio/pack.mjs) renders the effects of two builds to compare by ear. [table.mjs](audio/table.mjs), [bands.mjs](audio/bands.mjs), [pitch.mjs](audio/pitch.mjs) and [pump.mjs](audio/pump.mjs) measure the files. Each states its arguments at the top.

## Verification

[verify.mjs](gates/verify.mjs) builds once, checks that the build stays unchanged and runs the [standard checks](../tests/README.md). [test-files.mjs](gates/test-files.mjs) bounds test concurrency. [artwork-check.mjs](gates/artwork-check.mjs) checks the cast, occupied space and spawn requests in a street. See the [street guide](../docs/authoring-streets.md#the-scene) for interpreting a warning. The project's own [lint rules](eslint-rules/) catch a script step that is never yielded, an unexplained number, a second name for a constant and a second public class in a file.
