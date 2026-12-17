# Tools

One line per script. Run them from the repository root; `npm run` names are in `package.json`.

## Building (build/)

What `npm run build` and the page bundles read and produce.

- `build/build.mjs` (`npm run build`): compiles `src/` to `dist/`, generates the street pictures, sprite sizes and picture modules, and bundles the page (`dist/browser-bundle.js`).
- `build/serve.mjs` (`npm start`): serves `index.html` and `dist/` for the browser.
- `build/indexed-png.mjs`: reads and writes the one picture format, an 8-bit indexed PNG; a wrong picture stops with its file name and what is wrong.
- `build/shipped-artwork.mjs`: decodes every shipped picture once (sprites, font tiles, splash, titles) into the module `badstr:artwork`.
- `build/picture-pack.mjs`: packs decoded pictures into one blob and an index and serves them to esbuild as a module.
- `build/picture-folder.mjs`: a family's own pictures, for Node (`readPictureFolder`) and for the page (`pictureFolder` plugin).
- `build/page-bundle.mjs`, `build/build-page.mjs`: the page bundle step `npm run build` uses, and a command that runs it for a game page of your own (its streets, families and picture folders); see [A page of your own](../docs/authoring-enemies.md#a-page-of-your-own).
- `build/sprite-sizes.mjs`: the size of every sprite bitmap, which the shipped pose sheets read while they load.
- `build/png-import.mjs`: lets a source import a picture file (a street imports its panorama) and puts the picture inside the sources that import one, in `dist/`.

## The gates and comparisons (gates/)

- `gates/verify.mjs` (`npm run verify`): build, type check, lint, format check and every test file side by side; the whole output of a run is written to a log file whose path a failure prints.
- `gates/test-files.mjs`: runs node's test runner on files or globs, as many at once as the machine has cores minus two; the test scripts of `package.json` and `verify` go through it.
- `gates/compare-builds.mjs`: plays two built checkouts side by side, with random interventions, and reports the first slot field that differs (README, "Comparing two builds").
- `gates/compare-journeys.mjs`: the same question, pictures included, for what no tape reaches: the menu, games of one and two players, game over, the high-score table and name entry, the demo, stage cards, the time bonus, and 200 journeys of random keys. `node tools/gates/compare-journeys.mjs <old build> <new build>` presents every picture on both built checkouts and reports how many differ and the first difference of each kind (about a quarter of an hour; `--only <text>` for one journey, `--save <directory>` for the two pictures).
- `gates/artwork-check.mjs`: an author's tool (see [Authoring a street](../docs/authoring-streets.md)): checks a street's encounter against the room, slot and size limits the script cannot see.

## The baseline (baseline/)

- `baseline/write-baseline.mjs` (`node tools/baseline/write-baseline.mjs --replace`): writes `tests/replays/baseline.json`, the game's own state, clock, speaker and sound for every tape. Only for an approved change of play, in a commit of its own.

## Evidence about the original (need the evidence checkout; see their READMEs)

- `artwork/`: reads the original's displayed streets and checks the street pictures against them ([README](artwork/README.md)).
- `proofs/hit-extents.mjs`: the exhaustive comparison of the original's hit tests with the game's world-unit form (a few minutes; `tests/hit-extents.test.mjs` runs a reduced domain).

## The original

The [DOS verification snapshot](https://github.com/pavkam/bad-street-remade/tree/dos-verification-v1) preserves the seven immutable originals, recovered instructions, Ghidra export, the DOS recordings and the tools that made them. The original files came from the [EC1841 BADSTR directory](https://github.com/pavkam/EC1841/tree/cd4d2f42074f247d6f8e3da1a5148f0faab960d9/C/Games/BADSTR).

## Comparing two builds

`node tools/gates/compare-builds.mjs <old build> <new build> [--seeds N] [--skip-spawns] [--new-unit field=N]` compares two built checkouts (each with `dist/` and `tests/adapters/`, after `npm run build`) update by update.

Both play the same fighters, crowds, thrown objects and street openings with the same random numbers and a random input script, while seven random interventions per run hit actors with any impact (lifts, knockbacks, transformations, links) or signal, free their slots in the middle of a script, run their timers out or kill them; every spawn preset and behavior is also killed at several updates.

It prints the first differing update and fields of the first differing scenarios and exits 1 when any differ (about 6,500 scenarios). Use it for refactorings of the units, which must change nothing: `tests/tools/compare-builds.test.mjs` (`npm run check:tools`) shows that it turns red when a transformed actor stops saving or restoring its artwork.

When a change redefines the unit of a slot field (`projectedX` counted in another unit), `--new-unit projectedX=2` divides that field of the new build by 2 before comparing, so the field stays in the comparison and a wrong position still differs.

The bomb, the heart, the purse and the invisible projectile are listed by name as "not played" for the starts the game never makes:

- the stage's Default start of a bomb or a heart;
- any start but their own;
- a death forced while they exist.

The provenance is in `docs/evidence/removed-actor-routines.md`. The tool prints how many starts it skips and stops when a listed name no longer exists.
