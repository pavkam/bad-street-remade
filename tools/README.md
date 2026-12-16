# Tools

One line per script. Run them from the repository root; `npm run` names are in `package.json`.

## Building (build/)

What `npm run build` and the page bundles read and produce.

- `build/build.mjs` (`npm run build`): compiles `src/` to `dist/`, generates the score, street pictures, sprite sizes and picture modules, and bundles the page and `dist/resources.js`.
- `build/serve.mjs` (`npm start`): serves `index.html` and `dist/` for the browser.
- `build/indexed-png.mjs`: reads and writes the one picture format, an 8-bit indexed PNG; a wrong picture stops with its file name and what is wrong. `build/game-palette.mjs`: the palette file every picture is checked against.
- `build/shipped-artwork.mjs`: decodes every shipped picture once (sprites, font tiles, splash, titles) into the module `badstr:artwork`.
- `build/picture-pack.mjs`: packs decoded pictures into one blob and an index and serves them to esbuild as a module.
- `build/picture-folder.mjs`: a family's own pictures, for Node (`readPictureFolder`) and for the page (`pictureFolder` plugin).
- `build/page-bundle.mjs`, `build/build-page.mjs`: the page bundle step `npm run build` uses, and a command that runs it for a game page of your own (its streets, families and picture folders); see [A page of your own](../docs/authoring-enemies.md#a-page-of-your-own).
- `build/sprite-sizes.mjs`: the size of every sprite bitmap, which the shipped pose sheets read while they load.
- `build/sound-folder.mjs`: a family's own sounds, for Node (`readSoundFolder`) and for the page.
- `build/panorama-artwork.mjs`: compiles each street's panorama and checkpoint patches to palette indices.
- `build/score-codec.mjs`: compiles the cues and instruments under `assets/music` into the score module.

## The gates and comparisons (gates/)

- `gates/verify.mjs` (`npm run verify`): build, type check, lint, format check and every test file side by side; the whole output of a run is written to a log file whose path a failure prints.
- `gates/test-files.mjs`: runs node's test runner on files or globs, as many at once as the machine has cores minus two; the test scripts of `package.json` and `verify` go through it.
- `gates/check-pictures.mjs` (`npm run check:pictures`): the picture comparison: every test that imports `tests/replays/picture-mode.mjs` or the gameplay suite, with `BADSTR_PICTURES=1`, both profiles, pixels and presentations. `npm run check:rules` is the same tapes without pictures, in CGA.
- `gates/verify-candidate.mjs` (`npm run verify:candidate`): replays the tape definitions of the evidence tag in both profiles against the frozen original observations; no lock, no network. What it adds to `check:pictures` is only that the definitions come from the tag, which `tests/tag-tape-inputs.test.mjs` holds the game's own to (`record-tag-tape-inputs.mjs` records them), so it runs as a part of `verify:reference` and nowhere else.
- `gates/verify-reference.mjs` (`npm run verify:reference`, `npm run test:original`): the locked reference run against the evidence tag; read the project README before starting one.
- `gates/prepare-archive.mjs` (`npm run prepare:archive -- <directory>`) and `gates/verify-archive.mjs` (`npm run verify:archive -- --archive <directory>`): make a checkout of the evidence tag, and run against it the steps of the reference that need nothing else (about a minute). Both, and `verify-reference.mjs`, use `reference/archive.mjs`.
- `gates/compare-builds.mjs`: plays two built checkouts side by side, with random interventions, and reports the first entity field that differs (README, "Comparing two builds").
- `gates/compare-pictures.mjs`: the same question for what is displayed. `record <directory>` replays every tape in both profiles on the build in `dist/` and writes a digest of every presented picture; `check <directory>` replays again (on another build) and lists the presents whose digest differs, by stage frame. Build the old version, record, build the new one, check; no difference means the page shows the same pictures. A tape id after the directory limits it to that tape.
- `gates/compare-journeys.mjs`: the same question for what no tape reaches: the menu, games of one and two players, game over, the high-score table and name entry, the demo, stage cards, the time bonus, and 200 journeys of random keys. `node tools/gates/compare-journeys.mjs <old build> <new build>` presents every picture on both built checkouts and reports how many differ and the first difference of each kind (about a quarter of an hour; `--only <text>` for one journey, `--save <directory>` for the two pictures).
- `gates/artwork-check.mjs`: an author's tool (see [Authoring a street](../docs/authoring-streets.md)): checks a street's encounter against the room, slot and size limits the script cannot see.

## Recording the original (reference/)

The recorders below need the evidence checkout; the rest of `reference/` is described under the next heading.

- `reference/record-name-entries.mjs` (`node tools/reference/record-name-entries.mjs <archive>`): records the original's high-score name entry for the cases of `tests/replays/name-cases.mjs` and requires it equal to `tests/fixtures/name-entry.json` (about 17 s; a step of `verify:archive`).
- `reference/record-sound-frames.mjs` (`node tools/reference/record-sound-frames.mjs <archive>`): records the original's cue cells and loop passes frame by frame for every tape and requires them equal to `tests/fixtures/sound-frames.json` (minutes; `verify:reference` does it with its own captures).
- `reference/record-keyboard.mjs` (`node tools/reference/record-keyboard.mjs <archive>`): records the original's keyboard handling for the cases of `tests/replays/keyboard-cases.mjs` and requires it equal to its fixture.
- `reference/record-frames.mjs` (`node tools/reference/record-frames.mjs <archive> <subject>`): records the original's frame cases for a subject and requires them equal to its fixture; a fixture is never overwritten.
- `reference/record-tag-tape-inputs.mjs`: records the tag's tape definitions, which `tests/tag-tape-inputs.test.mjs` holds the game's own to.

## Evidence about the original (need the evidence checkout; see their READMEs)

- `artwork/`: reads the original's displayed streets and checks the street pictures against them ([README](artwork/README.md)).
- `reference/`: the replay contract and candidate comparison, the recording of original observations ([observations](reference/observations/README.md)) and the input-only route search ([route-search](reference/route-search/README.md)).
- `proofs/fault-check.mjs`: changes five rule values in the build (a damage, a percent, a timer, a random bound, a sound cue), one at a time, and shows that the rules check goes red for each.
- `proofs/hit-extents.mjs`: the exhaustive comparison of the original's hit tests with the game's world-unit form (a few minutes; `tests/hit-extents.test.mjs` runs a reduced domain).

## Original comparison

The [DOS verification snapshot](https://github.com/pavkam/bad-street-remade/tree/dos-verification-v1) preserves the seven immutable originals, recovered instructions, Ghidra export, original comparisons and extraction tools. The original files came from the [EC1841 BADSTR directory](https://github.com/pavkam/EC1841/tree/cd4d2f42074f247d6f8e3da1a5148f0faab960d9/C/Games/BADSTR).

To check local source and artwork changes against that reference, use a Git checkout with Python 3, venv and pip installed.

```sh
git fetch origin tag dos-verification-v1
npm run verify:candidate   # required before queueing a reference run: replays every tape against the frozen original, a few minutes, no lock
npm run prepare:archive -- /path/to/archive   # once: clone of the tag, packages, reference built (minutes)
npm run verify:archive -- --archive /path/to/archive   # about a minute: title, street camera and artwork (streets 2 to 5 and the grey stoops of 1 and 6), hit cues, the name entry, stage cards, stage clear, two players, game over, menu and demo, the keyboard, both cue recordings
npm run verify:reference
```

`npm run verify:candidate` builds the working tree, takes the tag's tape definitions and first entries from the tag's files and compares every recording (its EGA half) with the frozen observations. `npm run verify:archive` runs the steps against the original that need only a prepared checkout of the tag (the same ones `verify:reference` runs first, before its long replays), so a tool fault shows in a minute instead of after the replays. Neither re-records the original, so neither replaces `verify:reference`; it finds a changed behaviour or a first entry the candidate does not honour in minutes.

This command builds two temporary copies with their own lockfiles. One contains the current working game, including local edits, new non-ignored files and deletions. The other checks the original file hashes and runs the archived suite and x86 recorder at the pinned evidence tag.

The reference converts each stage frame to visible RGBA pixels and named session and actor values, and records every frozen browser presentation and speaker request on an injected clock. The [observation format](reference/observations/README.md) documents the units, sources, and reproduction command.

The candidate replays the reference inputs and compares its output to the captured DOS observations and the accepted timing recordings. Both copies are removed afterward. `npm run test:original` runs the instruction-oracle checks alone.

## Comparing two builds

`node tools/gates/compare-builds.mjs <old build> <new build> [--seeds N] [--skip-spawns] [--new-unit field=N]` compares two built checkouts (each with `dist/` and `tests/adapters/`, after `npm run build`) update by update.

Both play the same fighters, crowds, thrown objects and street openings with the same random numbers and a random input script, while seven random interventions per run hit entities with any impact (lifts, knockbacks, transformations, links) or signal, free their slots in the middle of a script, run their timers out or kill them; every spawn preset and behavior is also killed at several updates.

It prints the first differing update and fields of the first differing scenarios and exits 1 when any differ (about 6,500 scenarios). Use it for refactorings of the actors, which must change nothing: `tests/tools/compare-builds.test.mjs` (`npm run check:tools`) shows that it turns red when a transformed actor stops saving or restoring its artwork.

When a change redefines the unit of an entity field (`projectedX` counted in another unit), `--new-unit projectedX=2` divides that field of the new build by 2 before comparing, so the field stays in the comparison and a wrong position still differs.

The bomb, the heart, the purse and the invisible projectile are listed by name as "not played" for the starts the game never makes:

- the stage's Default start of a bomb or a heart;
- any start but their own;
- a death forced while they exist.

The provenance is in `docs/evidence/removed-actor-routines.md`. The tool prints how many starts it skips and stops when a listed name no longer exists.
