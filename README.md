# Bad Street Brawler

A TypeScript reconstruction of the DOS game. All ten stage variants run with the original artwork, music, encounters and controls. Canvas presents the frames and Web Audio plays tones and impact sounds.

## Play

Use Node.js 22.18 or later in the 22.x series.

```sh
npm ci
npm start
```

Open [the local game](http://127.0.0.1:8088), choose a graphics mode and click **Play**. Move with the arrows. Combine a direction with Enter or Numpad 5 to attack. F1 toggles sound, F2 toggles music and Ctrl-X ends the game.

## Resume work on another machine

Clone or pull `main`, then open Rex Tasks from inside the checkout and select **BADSTR — authored game content and browser modernization** (project 194). Its lanes, task statuses, dependencies, comments and history travel with [the board](.tasks): the tracked files are the project, lane and task JSON, one Markdown file per comment, and `.tasks/.history`.

After updating tasks, commit and push the changed files under `.tasks/` before switching machines, and pull before editing the board on the next machine. (`.tasks/tasks.sqlite3` is a snapshot from 13 December that nothing updates since; the JSON and Markdown files are the board.)

## Check gameplay

```sh
npm run verify
npx playwright install chromium --only-shell
npm run test:e2e:browser
```

Which command when:

| Command                    | When                                                     | What it compares                                                                                      | Time        |
| -------------------------- | -------------------------------------------------------- | ----------------------------------------------------------------------------------------------------- | ----------- |
| `npm run check:rules`      | after every edit of the game                             | every recorded tape, once: state, random requests, clock, speaker and the original's sound, no pixels | 3 s         |
| `npm run verify`           | before every commit                                      | types, lint, format, all tests, and a sample of the pictures (one street, one screen)                 | about 1 min |
| `npm run check:pictures`   | changes of `src/game/rendering`, assets and poses; CI    | every picture of every recording against the original (the same tests with pixels)                    | about 1 min |
| `npm run check:tools`      | changes of `tools/` or `tests/adapters`                  | the tests of `tools/compare-builds.mjs`                                                               | about 1 min |
| `npm run verify:reference` | the recordings or the original evidence; behind the lock | the original itself, re-recorded, and the candidate against it (`verify:candidate` is a part of it)   | 20 minutes  |

`npm run test:scenes` runs the rules replays alone with the karate tape. The [Chromium suite](tests/browser-e2e/README.md) drives the shipped page through a Stage 1 fight worth 225 points, exit and restart, a 22-column walk across the skyline, and menu-selected walks and attacks on Stages 2 and 3.

GitHub Actions runs `npm run verify`, `npm run check:pictures` and the Chromium suite on every push and pull request, and the reference run when the recordings or their tools change, once a week, and by hand (`.github/workflows/original.yml`).

Each [controller replay](tests/replays/scenarios.mjs) records its starting state and the frame of every key press or release. All ten streets have opening and ending coverage in both graphics modes. The routes exercise attacks, mutually exclusive bomb and extra-life drops, death, checkpoint restart, the time bonus and the order of later levels, including Level 10 looping to variant 6.

| Ending route           | Starting conditions                                                                                                                                                         |
| ---------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Streets 1, 2 and 3     | Play from the title and menu through the street and into its successor.                                                                                                     |
| Streets 4, 5, 7 and 10 | Start at a saved checkpoint and play the remaining encounters and street transition.                                                                                        |
| Streets 6, 8 and 9     | Start at a checkpoint. At a recorded frame, mark the spawn schedule complete in both implementations. The player must clear the remaining encounter and scroll to the exit. |

The [ending tapes](tests/replays/ending-routes.mjs) identify each setup and expected arrival frame. Input-only clears from the opening cover streets 4 to 10 (earning their checkpoints; the clear of street 9 loses one life on purpose), and death-and-continue tapes cover all ten streets, including restarts from checkpoints 1 and 2.

The [coverage matrix](docs/replay-coverage-matrix.md) is generated from the registry and lists every tape and gap; [compatibility results](docs/compatibility.md) state what each recording proves. A separate [street 6 replay](tests/karate-followup.test.mjs) checks a running jump, the karate follow-up and the subsequent checkpoint restart.

The tests check every displayed gameplay frame, live actor and player state, the sequence of random draws, timed presentations and speaker requests against [fixed observations](tests/replays/observations.json). Gameplay pixels, state and random choices come from the original routines. Timed audio and presentations come from the restored TypeScript baseline.

Failures identify the route, graphics mode and frame or interval.

To add coverage, record a tape with an explicit entry state. [Adding a tape](tools/reference/observations/README.md#adding-a-tape) lists the steps, from the route search to the counts in the docs, and what fails if one is skipped. For a tape of the original's own 23, the evidence checkout's `node tests/replays/capture-original.mjs --capture <scenario-id>` gives the independent CGA and EGA observations, and the same tape and random draws on the accepted timing baseline give presentations and sound.

Tapes added after the tag are recorded by [the observation tools](tools/reference/observations/README.md), using keys found by the [route search](tools/reference/route-search). The pixels, the state and the random requests of a recording are the original's (read from the DOS machine); its clock, presentations and speaker requests are the tag's TypeScript controller's, because the DOS timing and speaker are analog (docs/compatibility.md, "What each recording proves"). Check the changed behavior in both modes before accepting new expected values.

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

The reference converts each stage frame to visible RGBA pixels and named session and actor values, and records every frozen browser presentation and speaker request on an injected clock. The [observation format](tools/reference/observations/README.md) documents the units, sources, and reproduction command.

The candidate replays the reference inputs and compares its output to the captured DOS observations and the accepted timing recordings. Both copies are removed afterward. `npm run test:original` runs the instruction-oracle checks alone.

## Comparing two builds

`node tools/compare-builds.mjs <old build> <new build> [--seeds N] [--skip-spawns] [--new-unit field=N]` compares two built checkouts (each with `dist/` and `tests/adapters/`, after `npm run build`) update by update.

Both play the same fighters, crowds, thrown objects and street openings with the same random numbers and a random input script, while seven random interventions per run hit entities with any impact (lifts, knockbacks, transformations, links) or signal, free their slots in the middle of a script, run their timers out or kill them; every spawn preset and behavior is also killed at several updates.

It prints the first differing update and fields of the first differing scenarios and exits 1 when any differ (about 6,500 scenarios). Use it for refactorings of the actors, which must change nothing: `tests/tools/compare-builds.test.mjs` (`npm run check:tools`) shows that it turns red when a transformed actor stops saving or restoring its artwork.

When a change redefines the unit of an entity field (`projectedX` counted in another unit), `--new-unit projectedX=2` divides that field of the new build by 2 before comparing, so the field stays in the comparison and a wrong position still differs.

The bomb, the heart, the purse and the invisible projectile are listed by name as "not played" for the starts the game never makes:

- the stage's Default start of a bomb or a heart;
- any start but their own;
- a death forced while they exist.

The provenance is in `docs/removed-actor-routines.md`. The tool prints how many starts it skips and stops when a listed name no longer exists.

## Runtime

For a guided tour of `src/` (how a frame is produced and where each kind of content lives), read the [architecture guide](docs/architecture.md).

[BrowserGame](src/game.ts) owns keyboard events and timing, [CanvasPresenter](src/canvas-presenter.ts) the Canvas, and hands sound to a [Web Audio speaker](src/game/audio/web-audio-speaker.ts). [BadstrGame](src/game/controller.ts) runs the session loop, the clock and key polling; the title menu, the stage loop and the attract demo are separate flows in [src/game/flow](src/game/flow).

[Session state](src/game/session) holds players, scores, the HUD and the high-score table; the clock and the stage counter are drawn as formatted numbers, the turn is the [player ordinal](src/game/session/player-ordinal.ts) (a player stays in their own record), and the player's restart point in a street is its `checkpoint`.

Every tunable value a designer might change (lives, clock and checkpoint penalties, the time-bonus rounds, menu, table and attract waits) is in [parameters.ts](src/game/parameters.ts), one documented object per subject and pinned by `tests/parameters.test.mjs`; byte wraps and layout geometry stay beside their code.

[Streets](src/game/streets) own progression and select the street, cast and encounters; each street is one value made by [`street()`](src/game/streets/street.ts); [`ORIGINAL_STREETS`](src/scenarios/original-streets.ts) lists the ten and a game or test can be given a list with another street, and likewise a list of actor families with another enemy. [Actors](src/game/actors) own movement choices, reactions and lifecycle.

The [bundled artwork](assets/graphics) includes individual sprites, the [pieces of the status panel's bars](assets/graphics/hud) (named in [hud-paint.ts](src/game/rendering/scene/hud-paint.ts)), the one-sheet [screen font](assets/graphics/font.png), the 640 × 200 publisher splash, and the editable 320 × 200 title picture, all indexed PNGs of one 256-colour palette.

Entity records keep the original's byte arithmetic as explicit rules: `x` wraps in a 512-unit world, position and row quantities wrap at 256, and health and pending steps are signed ([coordinates](src/game/entities/coordinates.ts)). Each enemy is data plus one behaviour class; the [enemy guide](docs/authoring-enemies.md) walks through a worked example, and [sizes and places](src/game/entities/street-room.ts) decide which enemies can share a screen: the street has room for two.

[Actor spawns](src/game/actors/families.ts) declare starting health, scene position, facing and optional expiry for each named preset.

The [pose sheets](src/game/actors/shared/pose-sheet.ts) (one file per cast family, assembled by [sheets.ts](src/game/actors/sheets.ts)) connect named animation poses to their editable bitmaps; each bitmap is named after its pose, as in `sprites/player/short-punch.png`, and the build decodes the pictures once (`tools/shipped-artwork.mjs`); `src/resources.ts` keys them by that name, not by a global image number.

The build checks that every sprite belongs to a pose. A pose that draws nothing has no picture (`picture: null`, named `Hidden` by convention).

Each of the five [street panoramas](assets/graphics/panoramas) is one picture. Stages five apart share a street, so 1 and 6 use the same one. Each street has one shared opening panorama, and a checkpoint entry is a rectangular patch over it that supplies the section that differs when play resumes.

Where the original repeats the scenery past the drawn art, the camera reads the repeat instead of failing. The game draws into a 320 × 200 picture of palette indices, which the presenter maps to Canvas colours. The [artwork guide](tools/artwork/README.md) explains how to edit or rebuild them and check every scroll phase against DOS.

Removed original routines are listed, with the trace that justified each deletion, in [removed-actor-routines](docs/removed-actor-routines.md). The scene renderer's state lives in [renderer.ts](src/game/rendering/scene/renderer.ts); [setup.ts](src/game/rendering/scene/setup.ts) loads a street's picture and resets its viewport.

The [HUD layout](src/game/ui/hud-layout.ts) positions both player panels, the timer and stamina bars in glyph columns and rows. The [font](src/game/ui/font.ts) names each tile code and maps characters to it.

The [screen layouts](src/game/ui/screen-text.ts) place words and live values by layout rules (stacked menu options, aligned credits, a centred footer) and name each exception. Spaces erase previous text. The copyright sign occupies two glyph cells in the original font.

The [ten street scenarios](src/scenarios) (see [Authoring a street](docs/authoring-streets.md) to add one) name the cast, street landmarks and checkpoint fights. A stage can wait until a landmark passes, repeat a wave, pause for a fight, and resume from an earned checkpoint. The scripts run as ordinary TypeScript generators.

The demo player's moves are chosen in [src/game/input/attract-gestures.ts](src/game/input/attract-gestures.ts) (the demo's flow is `src/game/flow/attract-demo.ts`): weighted gestures. Each gesture specifies the buttons to hold and how many times the player should read them before choosing again. The seven-poll walk to the right has three of the sixteen possible draws.

The game uses native randomness and monotonic time. Verification supplies recorded draws and a controlled clock. It covers the exercised paths and compares sound requests. Electrical speaker waveforms, Tandy video and analog joysticks are outside the supported browser profiles. [Compatibility results](docs/compatibility.md) state exactly what is verified, how to reproduce it and the known gaps.

The music lives in [editable score files](assets/music). Each cue defines note lengths, instruments and named phrases; instruments glide and vibrate in whole frequency units (the speaker's smallest pitch step). The cues, their selectors and their priorities are one table in [sound-cues.ts](src/game/audio/sound-cues.ts), pinned by `tests/sound-cue-catalog.test.mjs`, and `tests/compiled-score.test.mjs` pins the compiled score itself. The [street theme](assets/music/street-theme.score) is a complete example.
