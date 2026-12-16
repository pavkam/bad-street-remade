# Tools

One line per script. Run them from the repository root; `npm run` names are in `package.json`.

## The build and the gates

- `build.mjs` (`npm run build`): compiles `src/` to `dist/`, generates the score, street pictures, sprite sizes and picture modules, and bundles the page and `dist/resources.js`.
- `verify.mjs` (`npm run verify`): build, type check, lint, format check and every test file side by side; the whole output of a run is written to a log file whose path a failure prints.
- `verify-candidate.mjs` (`npm run verify:candidate`): replays every tape in both profiles against the frozen original observations; no lock, no network.
- `verify-reference.mjs` (`npm run verify:reference`, `npm run test:original`): the locked reference run against the evidence tag; read the project README before starting one.
- `prepare-archive.mjs` (`npm run prepare:archive -- <directory>`) and `verify-archive.mjs` (`npm run verify:archive -- --archive <directory>`): make a checkout of the evidence tag, and run against it the steps of the reference that need nothing else (about a minute). Both, and `verify-reference.mjs`, use `reference/archive.mjs`.
- `record-name-entries.mjs` (`node tools/record-name-entries.mjs <archive>`): records the original's high-score name entry for the cases of `tests/replays/name-cases.mjs` and requires it equal to `tests/fixtures/name-entry.json` (about 17 s; a step of `verify:archive`).
- `record-sound-frames.mjs` (`node tools/record-sound-frames.mjs <archive>`): records the original's cue cells and loop passes frame by frame for every tape and requires them equal to `tests/fixtures/sound-frames.json` (minutes; `verify:reference` does it with its own captures).
- `compare-builds.mjs`: plays two built checkouts side by side, with random interventions, and reports the first entity field that differs (README, "Comparing two builds").
- `compare-pictures.mjs`: the same question for what is displayed. `record <directory>` replays every tape in both profiles on the build in `dist/` and writes a digest of every presented picture; `check <directory>` replays again (on another build) and lists the presents whose digest differs, by stage frame. Build the old version, record, build the new one, check; no difference means the page shows the same pictures. A tape id after the directory limits it to that tape.
- `serve.mjs` (`npm start`): serves `index.html` and `dist/` for the browser.

## Pictures and content the build reads

- `bitmap.mjs`: reads an authored BMP; a wrong picture stops with its file name and what is wrong.
- `shipped-artwork.mjs`: decodes every shipped picture once (sprites, font tiles, splash, titles) into the module `badstr:artwork`.
- `picture-pack.mjs`: packs decoded pictures into one blob and an index and serves them to esbuild as a module.
- `picture-folder.mjs`: a family's own pictures, for Node (`readPictureFolder`) and for the page (`pictureFolder` plugin).
- `page-bundle.mjs`, `build-page.mjs`: the page bundle step `npm run build` uses, and a command that runs it for a game page of your own (its streets, families and picture folders); see [A page of your own](../docs/authoring-enemies.md#a-page-of-your-own).
- `sprite-sizes.mjs`: the size of every sprite bitmap, which the shipped pose sheets read while they load.
- `panorama-artwork.mjs`: compiles each street's panorama and checkpoint patches to palette indices.
- `score-codec.mjs`: compiles the cues and instruments under `assets/music` into the score module.

## Evidence about the original (need the evidence checkout; see their READMEs)

- `artwork/`: reads the original's displayed streets and checks the street pictures against them ([README](artwork/README.md)).
- `reference/`: the replay contract and candidate comparison, the recording of original observations ([observations](reference/observations/README.md)) and the input-only route search ([route-search](reference/route-search/README.md)).
- `proofs/hit-extents.mjs`: the exhaustive comparison of the original's hit tests with the game's world-unit form (a few minutes; `tests/hit-extents.test.mjs` runs a reduced domain).
