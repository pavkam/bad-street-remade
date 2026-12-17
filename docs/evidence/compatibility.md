# Compatibility results

This page states what is verified against the DOS original, by which check, and how to reproduce it.
It claims only the paths listed here. "Original" means the DOS executable and data files recorded in the
Git tag `dos-verification-v1` (commit `30da342def0e045a49adff4ea7f76b03e1b8fe8d`); the tag is never
modified. "Candidate" means this checkout's TypeScript game. `npm run verify` runs on every head, `npm run test:e2e:browser` on every head that lands on main,
and the locked reference run on every head that changes the game (`src/` or `assets/`); a head that
only changes tests, docs or tools lands without it.

The page runs from what is claimed to what is not: the [summary](#summary), the [approved departures](#approved-departures-from-the-original) (every other difference is a bug), the differences not yet decided, the known gaps, then how the recordings were made and how to reproduce them. How a statement came to be is in the commits and in the [log of removed routines](removed-actor-routines.md).

## Summary

| Area                           | What is compared                                                                 | Against                                  | Command                                                 |
| ------------------------------ | -------------------------------------------------------------------------------- | ---------------------------------------- | ------------------------------------------------------- |
| Gameplay tapes                 | Every gameplay frame: pixels, session and actor state, random requests           | Original, per tape (EGA recording)       | `npm run verify:reference`, `npm run test:scenes`       |
| Timing, presentations, speaker | Frozen-clock presentations and speaker requests                                  | Accepted TypeScript baseline (see below) | same                                                    |
| Street camera                  | 52 routes, 8,204 frames, hit shake and street ends                               | Original                                 | `npm run verify:reference`                              |
| Street hit cues and end gates  | 52 traces                                                                        | Original                                 | `npm run verify:reference`                              |
| Music and effects              | All 23 cues and every recorded phrasing step                                     | Original instruction playback            | `npm run verify:reference`, `tests/audio-cues.test.mjs` |
| Title and splash               | Pixels                                                                           | Chromium recordings of the shipped page  | `npm run verify:reference`                              |
| Instruction effects            | 40,077 native instruction-effect comparisons (7 faulting-operand cases)          | Original x86 instructions                | `npm run test:original`                                 |
| Reference contract             | 103,953 original-instruction cases through 27 TypeScript contracts               | Original x86 instructions                | `npm run test:original`                                 |
| Shipped page                   | Chromium suite: fight, exit and restart, skyline walk, stages 2 and 3, Web Audio | Recorded browser baseline                | `npm run test:e2e:browser`                              |

## The picture

The game has one look, the EGA one (#1151): it draws one 320 × 200 picture of colours and the
presenter copies them to the Canvas, so a claim is about the colours shown. The recordings from DOS hold the
original's two graphics modes; only the EGA half is compared with the game.

- **Gameplay tapes**: all 46 tapes of the [coverage matrix](replay-coverage-matrix.md) have an original
  observation in both original modes (92 recordings, 2,058 intervals of 32 frames, 64,576 gameplay frames in
  total, 32,288 per profile); the EGA half of each is compared. Pixels, state and random requests of each recording
  come from the original.
- **Street camera**: 26 reachable level and checkpoint starts
  ([calibration](../../tests/replays/camera.md)).
- **Title and splash**: the EGA recording.
- **Artwork**: the five street panoramas and checkpoint patches are checked against DOS in every scroll
  phase ([artwork guide](../../tools/artwork/README.md)).

Tandy video is not claimed.

## Approved departures from the original

Where the game shows or scores something other than the original on purpose, it is listed here, with the
date of the approval; every other difference is a bug. A departure has its own test table, and the rest
of what it touches stays pinned.

- **Player two's time bonus** (task #734, approved by Alex on 2026-12-16). The score is a plain number.
  In the original an extra life earned inside the stage-end time bonus (fewer than five lives) hands the
  tens addition the tile index of the cell left of the new lives bar: 0x50 for player one, which adds
  5,000 points; 109 (0x6d) for player two, which added 7,300 points and left places above nine, a stray
  glyph, in the score. Both players now get 5,000. Proof: `tests/score-places.test.mjs` compares the game
  with the byte-wise original (`tests/adapters/bcd-score.mjs`) for every score and a spread of awards and
  time bonuses, and for player two in every case outside the corner; the corner is the table in
  `tests/pins/time-bonus/time-bonus-departures.mjs` (57,304 becomes 55,004, 107,304 becomes 105,004,
  114,600 becomes 110,000). The pins `timeBonusOutsideCorner` and `hudScoreDecimal` in
  `tests/fixtures/session-rules.json` hold every row outside the corner (digests computed from commit
  2235a630, before the change). Provenance: the executable's time-bonus loop; the lives redraw and its cell.
- **No joystick in the menu** (task #1397, approved by Alex on 2026-12-16). The original's third option
  switched between KEYBOARD and JOYSTICK, and START was the fourth. The game reads the keyboard only, so the
  option is gone and START is 3. The recordings press the original's keys: `withRecordedMenu`
  (`tests/adapters/recorded/recorded-menu.mjs`) gives a replay the original's two lines and keys, and
  everything else of the menu is compared as before. The game's own options are in `tests/live-text.test.mjs`,
  and `tests/browser-e2e/game.spec.mjs` uses them on the page.
- **Every playthrough starts fresh** (Alex, 2026-12-17). The original had one set of player records and one
  stage clock for as long as it ran, so its demo began with the lives, the turn and the clock the last game
  left, and its menu kept them. A game and a demo now each have a session of their own (`src/session/`),
  and the demo has no lives and nobody's turn. Nothing that is shown, heard or played reads the difference.
  The recordings hold the original's values: `recordedSessionOf` (`tests/adapters/session-probe.mjs`)
  remembers what the last game left for the replays of the menu and of a game, the demo and a new game.
- **The pictures of the game** (Alex, 2026-12-16). The recordings decide how the game plays: state, random
  draws, clock and sound are compared, the pictures of play are not. The streets are being repainted, and
  the drawing does not copy the original's faults: a sprite is always drawn whole and where it stands, and
  the enemy's stamina gauge shows its value at once. No test compares the shipped artwork with the
  original's: the drawing is tested on stand-in pictures (`tests/adapters/stand-in-artwork.mjs`).
- **Four faults of the original's sound** (approved by Alex on 2026-12-17).
  - The punch, the strike forward and the knockback are heard. The original asks for them, but gives them the
    priority of the theme, and a request needs a higher one than what plays, so they never sounded. The theme
    is now weaker than every effect. Any other effect still cuts across the three, so nothing that was heard is lost.
  - An effect always sounds the same. In the original a voice kept its pitch and its vibrato from one effect to
    the next, and the speaker whose turn it was, so the low voice of a hit rose after a knockdown and fell after the end of
    a held strike. Every effect now starts afresh, and sounds as in its recording, which was made after a
    knockdown; where its vibrato begins is written in the sound (`begins`). Three effects do without the
    tail of the knockdown that is in their recordings: one tick of the lift and one of the purse, and in the
    recovery the tone that sounded through the rest of its first voice.
  - An effect called off before its first step leaves the theme as it was. In the original the theme fell
    silent first, for up to 15 steps: a pause that grew back by one for every eight steps the theme had played. After an
    effect that was heard, the theme waits its 15 steps as before.
  - An extra life won when the fanfare was the last effect played starts the fanfare again. In the original it
    stayed silent. While the fanfare plays, a second life still does not start it again.

  Proof: `tests/sound-departures.test.mjs`, with the table in `tests/pins/sound-departures/sound-departures.mjs`.
  The recordings are unchanged: `withRecordedSound` (`tests/adapters/recorded/recorded-sound.mjs`) takes the
  four back for a replay, and everything else of the sound is compared as before. The adapter was held to the
  build before the changes (0b09c44a): 60 games of random keys and 750,000 ticks of random requests ask the speaker for
  the same. When the effects came to start afresh it was held to itself before that (0480d51c), with 1,000,000 ticks of random requests.

## Known differences, not yet decided by Alex

- **The restart point earned on street 6 after a life lost in the clear delay of street 5 or 10**
  (task #1258). A life lost while the clear delay runs takes the player on to the next street with the
  restart point reached on the one they won, so street 6, which has two restart points, is entered at a
  third: the original plays it from its opening with 80 seconds on the clock, and so does the game
  (`tools/reference/observations/unlisted-restart-point.mjs`). The checkpoint that opening then earns is
  the street's own second point in the game. The original counts on to a fourth point, reading street 7's
  table entries: a later life lost on street 6 restarts there with 60 seconds on the clock, the picture
  from column 62 and the street's script 8 bytes into its second stretch.

## Known gaps

- **Every level has an input-only clear; Level 9's loses one life.** `clear-8` (1,960 key edges, successor at stage frame 1,707, checkpoints at frames 354 and 1,214, no life lost) and `clear-9` were found by the segment-wise search `tools/reference/route-search/beam-segment.mjs`. **`clear-9` clears Level 9 with one life lost**, so it is not a no-death clear: it earns both checkpoints (frames 810 and 1,838), loses the life at frame 2,300 after checkpoint 2, and the street restarts there with full stamina and a fresh stage clock (`resetStageState` reinitialises the timer), then reaches Level 10's variant at stage frame 4,224 with four lives (tape 4,232 frames, 4,222 key edges). It therefore also covers a death, the checkpoint respawn and the clock reset in one run. A no-death route was not found: the fatties-and-gorilla fight at column 195 costs 8 of the 10 stamina and the stage clock (150 s, about 2,616 frames) drains the rest before the final stretch ends. A no-death route could be added later as a second tape.
- **No death after a checkpoint for Levels 1, 2, 3 and 7** (Levels 8 and 9 have one deep in the street, after checkpoint 2). Level 7 was tried: standing still after checkpoint 1 only ends the run after the stage clock drains stamina, 2,359 frames, so no cheap route exists.
- **No checkpoint-entry tape for Levels 1 to 3.** Their checkpoints are covered only as earned during the menu clears.
- **Level 5 checkpoint-2 street patch**: the `clear-5` search found that the candidate painted beyond the street picture at the checkpoint-2 patch. It was fixed (board #375: the street scenery repeats past the art) and `clear-5` now matches the original in both profiles.
- Coverage is of the exercised routes. Other fights, drops and orders of events are covered only to the extent that these tapes and the 52 camera routes reach them.

## Tapes

The full table (level × opening, checkpoint entry, checkpoint earned, death and continue,
ending, input-only clear, plus one row per tape with provenance) is the generated
[replay coverage matrix](replay-coverage-matrix.md). `tests/coverage-matrix.test.mjs` fails when the
matrix differs from the registry or a tape is registered without a row, so it is the authority; this page
only groups the classes.

| Class                                                | Tapes                                                                                                                      | Recorded by                                                                                                                    |
| ---------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------ |
| Opening fights, 150 frames each                      | `opening-1` to `opening-10`                                                                                                | Tag recorder on the original                                                                                                   |
| Checkpoint death and restart, bomb drop              | `checkpoint-death` (Level 4), `bomb` (Level 7)                                                                             | Tag recorder                                                                                                                   |
| Menu-started clears                                  | `victory` (Level 2), `ending-1`, `ending-3`                                                                                | Tag recorder                                                                                                                   |
| Checkpoint-started clears                            | `ending-4` to `ending-10` (Levels 6, 8 and 9 mark the spawn schedule finished at a recorded frame in both implementations) | Tag recorder                                                                                                                   |
| Level 6 karate follow-up and restart                 | `karate-followup`                                                                                                          | Tag recorder                                                                                                                   |
| Input-only clears from the opening                   | `clear-4`, `clear-5`, `clear-6`, `clear-7`, `clear-8`, `clear-9` (one life lost), `clear-10`                               | Original, through [`extra.mjs`](../../tools/reference/observations/extra.mjs); keys from a beam search that drove the original |
| Lost life and continue from the opening              | `death-1`, `-2`, `-3`, `-5`, `-7`, `-8`, `-9`, `-10`                                                                       | Original, through `extra.mjs`; keys from [`death.mjs`](../../tools/reference/route-search/death.mjs)                           |
| Lost life after a checkpoint, restart from it        | `death-4-cp1`, `death-5-cp1`, `death-6-cp1`, `death-10-cp2`                                                                | Original, through `extra.mjs`; clear prefix then released keys                                                                 |
| Entered at restart point 1, no input, Levels 8 and 9 | `death-8-cp1-entry`, `death-9-cp1-entry` (the stretch plays, a life is lost, the street restarts there)                    | Original, through `extra.mjs`; entry state of a checkpoint save, no keys                                                       |
| Deep death, Levels 8 and 9                           | `death-8-deep` (world column 174, checkpoints 1 and 2 earned), `death-9-deep` (column 236, checkpoints 1 and 2 earned)     | Original, through `extra.mjs`; best failed beam run, then `death.mjs` with `PREFIX_TAPE`                                       |

23 tapes come from the tag, 23 were recorded later by tooling in this repository: pixels, state and random requests on the unmodified original, clock, presentations and speaker requests from the tag's controller (see below)
([observation format](../../tools/reference/observations/README.md)). Existing records were never
rewritten: the later tapes only added keys to `observations.json` and `random.json`.
Checkpoint transitions that tag tapes already pass are asserted as landmarks in
[landmarks.mjs](../../tests/replays/landmarks.mjs) (Levels 1 and 3 menu clears); the tapes' recorded state
digests include the checkpoint byte, so these restate the original's values.

### What each recording proves

- **Pixels, state, random requests**: from the original for every tape. The candidate must match each 32-frame interval digest, the sequence of random bounds and the accepted draw values.
- **Clock, presentations, speaker requests**: from the accepted TypeScript baseline (the restored browser controller), not from the original, because the DOS speaker and video timing are analog. They catch regressions of the accepted browser timing; they do not prove DOS timing. Audio content against the original is the separate cue check (all 23 cues).
- **Later tapes** (clears and deaths) use a native controller whose state and pixels must reproduce the original exactly; their clock, presentation and speaker digests are new recordings of the candidate, like the karate follow-up.
- **Random draws** are supplied from the recorded tape; the production game uses `Math.random`. Exact DOS random sequences are not reproduced.

### Evidence revisions

**Presentation bound of the tag controller.** The tag's timing controller (`tests/replays/controller.mjs` at `dos-verification-v1`) stops a replay after 2,500
presentations (`++presented < 2500`), a guard against a runaway loop. The deep death tapes present more
frames than that (`death-9-deep` alone replays 2,335 street frames, plus the menu and stage-start
presentations). Since commit `59d7671` the reader (`tools/reference/observations/reader.mjs`) registers a
module load hook that, for that one file, replaces the literal `++presented < 2500` with
`++presented < 4000` in the copy it loads (raised to 6,000 for `clear-9`, which presents about 4,230 frames; the candidate harness `tests/replays/controller.mjs` carries the same bound). It asserts first that the literal is present, so a changed tag
fails loudly instead of running unbounded. Nothing else changes: the tag checkout and its suite are
untouched, no recorded value of the 23 tagged tapes is edited, and a tape that ends under 2,500
presentations behaves exactly as before, because the bound only decides when a replay gives up. This is
the evidence revision of every recording made after `59d7671`; recordings made before it never reached the
bound. A tape that needs more than 6,000 presentations must raise the bound again and record that change
the same way.

### The name entry

`tests/fixtures/name-entry.json` holds the original playing from the tag's own seed of its high-score scene
(its `high-score-name` scene, `verify_scenes.py` at the tag): at stage frame 5 the last life, the score and the player's
death are written into its memory, and the original runs by itself through the death, the end of the
game, the name entry and the table back to the menu. [name-entry.mjs](../../tools/reference/observations/name-entry.mjs)
records every render (picture, lives, active player, and the name entry's cursor, byte offset and timeout
cells), the table and the random draws; `node tools/reference/record-name-entries.mjs <archive>` records it again and
requires the same result. [name-entry.test.mjs](../../tests/name-entry.test.mjs) plays the same keys with the same
draws on the game. The cases are in [name-cases.mjs](../../tests/replays/name-cases.mjs): a typed name, a
correction with backspace, a refused key, Enter at once, no key until the timeout (7,967 polls), the second
player, and the last rank, in the EGA recording.

What it does not cover: a score reaches the name entry only through this seed (which score asks for a name is the
session pins' part); the original keeps the active score's cells as scratch while a score is inserted, which no
picture shows, so they are not compared.

### The sound, frame by frame

`tests/fixtures/sound-frames.json` holds, for every tape in both profiles and every stage frame, the cue the original
had selected (data cell `0x7631`), the cue its sound sequencer had started (`0x7632`) and the passes of its main loop
(renders at `0x7ae7`) since the last frame or since the stage was set up, as runs of equal frames. The tag's scene
reference leaves the timer interrupt off, so its sequencer never ran; the recorder
([tap.mjs](../../tools/reference/observations/tap.mjs)) turns it on (vector `0x1c`, as on a PC), which leaves the tag's own
state, pictures and draws of all tapes byte-equal (the recording asserts it). The game's `Synthesizer` holds the two
cells as `selected` and `started`; `npm run check:rules` compares every tape in the replays it makes (and so does `npm run verify`). The replays hold the frozen
controller's longer stage card for their clock baselines, and the comparison takes those extra passes out
([frozen-stage-card.mjs](../../tests/adapters/recorded/frozen-stage-card.mjs)). `node tools/reference/record-sound-frames.mjs <archive>`
records it again; `npm run verify:reference` compares the captures it makes anyway.

## Outside the browser profile

Not claimed and not tested: exact DOS random number sequences, counter overflow, analog speaker
waveforms, Tandy video, joystick input and DOS services (files, interrupts, memory). Keyboard input,
Canvas, Web Audio frequency, noise and silence requests, `Math.random` and the monotonic clock replace
them. Audio is compared as requests (frequency, duration, order, timing on the controlled clock), not as
a waveform.

## Pinned fixtures and representation changes

The JSON fixtures in `tests/fixtures/` were recorded before the runtime dropped DOS-era storage (stored
character codes, packed score bytes, signed-byte fields, one-number states). They are never edited or
regenerated. A test adapter reads the current domain value and rebuilds the stored form, so the digest
compares the same bytes: shared adapters are in `tests/adapters/` and each fixture's capture module in
`tests/pins/<fixture>/` (see [tests/README.md](../../tests/README.md)). A fixture that fails after a change
means behaviour changed, not that the fixture is stale.

### Session rules kept as the original computed them

These rules look odd but are verified; each is a named rule in `src` and is pinned.

- **Stage completion byte.** A street's end is one byte (250 while played, 25 down to 0 once the last
  opponent is gone, the wrap past 0 ends it); `src/session/player.ts` is its only reader and
  keeps the pinned unreachable values (1, 0x80, 0xff) behaving as in the original.
- **Player turn.** The turn passes between the two players on a lost life. The original numbered them 1 and
  2 and swapped them with an exclusive-or of 3, which also maps 0 (nobody's turn) to 3; nobody's turn never
  reaches the swap (`tests/player-turn.test.mjs`).
- **Stage counter.** Two digits, wrapping to 0 after 99; the street's time limit, a whole number of seconds from 1 to 999
  (the clock panel has three digits), counts down from its value minus the checkpoint penalty (0, 30, 40, 60);
  the `Street` constructor refuses a street whose penalty leaves nothing.
- **Time bonus and lives bar.** An extra life earned during a ones addition (with fewer than five lives)
  redraws the lives bar, restarts the rounds at the lives drawn and adds 5,000 points on top of the
  tens addition, for both players (`awardTimeBonus` in `src/session/session.ts`). The original gave
  player one that (the cell left of the bar, 0x50), and player two 7,300 and a stray glyph: see
  [Approved departures](#approved-departures-from-the-original). The cases are in
  `tests/pins/time-bonus/time-bonus-cases.mjs`; the ones that departed are in `time-bonus-departures.mjs`.
- **Player spawn record.** The 20 spawn bytes per player the original keeps (`g_0000_7860`, `g_0000_7874`)
  are only swapped and cleared, never read; the game no longer holds them and the pins keep them (see
  [removed-actor-routines](removed-actor-routines.md)).
- **Sound.** Cue selectors, the order of the priorities and every note are pinned; a cue replaces the
  playing one only with a higher priority.

## Reproduce

Use Node.js 22.18 or later in the 22.x series and run `npm ci` first.

| What                                                        | Command                                                                                                                                                                                                                                                                   | Needs                                                                      |
| ----------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------- |
| Types, lint, format, unit tests and every controller replay | `npm run verify`                                                                                                                                                                                                                                                          | Nothing else                                                               |
| Only the controller replays                                 | `npm run test:scenes`                                                                                                                                                                                                                                                     | Built `dist` (the command builds)                                          |
| Coverage matrix drift                                       | `node tests/replays/coverage-matrix.mjs --write` regenerates it; the test fails on drift                                                                                                                                                                                  | —                                                                          |
| Candidate against the frozen original (before queueing)     | `npm run verify:candidate`                                                                                                                                                                                                                                                | Built `dist`, the tag fetched                                              |
| Steps against a prepared checkout of the tag alone          | `npm run prepare:archive -- <directory>` once, then `npm run verify:archive -- --archive <directory>` (about a minute)                                                                                                                                                    |
| Whole original comparison                                   | `git fetch origin tag dos-verification-v1` then `npm run verify:reference`                                                                                                                                                                                                | Git, Python 3 with venv and pip, network for the tag's locked dependencies |
| Instruction oracle only                                     | `npm run test:original`                                                                                                                                                                                                                                                   | the same                                                                   |
| Shipped page in Chromium                                    | `npx playwright install chromium --only-shell` then `npm run test:e2e:browser`                                                                                                                                                                                            | Playwright 1.66.0 Chromium headless shell                                  |
| Re-capture the original's tapes                             | see [observation format](../../tools/reference/observations/README.md): build a disposable clone of the tag (`npm ci`, `npm run build:reference`, `npm run build`), then `node tools/reference/observations/capture.mjs "$TAG_ROOT"` and compare with `observations.json` | Disposable clone of the tag                                                |
| Audio cue fixtures                                          | commands in [tests/audio-cues/README.md](../../tests/audio-cues/README.md)                                                                                                                                                                                                | Evidence checkout and the frozen browser build                             |
| Search for new tapes                                        | [`beam.mjs`](../../tools/reference/route-search/beam.mjs) (clears), [`death.mjs`](../../tools/reference/route-search/death.mjs) (lost life), with `TAG_ROOT` set to the built tag clone                                                                                   | Disposable clone of the tag                                                |

`npm run verify:candidate` is the candidate half alone: it builds this tree, takes the tag's tape definitions
and first entries from the tag's files (nothing is installed there), and replays every tape against the EGA recordings
against the frozen observations. It needs no lock, no Python and takes a few minutes; run it on the exact head
before queueing a reference run (a first entry the candidate does not honour fails within seconds). It does
not re-record the original.

`npm run prepare:archive -- <directory>` makes a prepared archive: a clone of the tag whose revision and seven original
files are checked, with its packages installed and the reference built. `npm run verify:archive -- --archive <directory>`
builds this tree and runs, against that archive, the street camera, the street
hit cues and end gates, the high-score name entry (recorded again and equal to `tests/fixtures/name-entry.json`), the stage cards, the stage count, two players, game over, the menu and demo, the keyboard and both cue recordings (all 23 cues, every phrasing step): the steps `verify:reference` runs
first, from the same list (`tools/reference/archive.mjs`), so that a tool fault shows before the long replays.

`npm run verify:reference` builds two temporary copies with their own lockfiles (the working tree
including local edits, and the tag), runs the archived suite and the x86 recorder, compares the candidate
against every recording and removes both copies. It takes tens of minutes, longer when the machine is busy. When several agents share a
machine, run it under one lock so two references do not compete for the CPU, for example
`/usr/bin/lockf -t 7200 /tmp/badstr-reference.lock npm run verify:reference`; the lock is a convention of
shared machines, not part of the project. GitHub Actions runs `npm run verify` and `npm run test:e2e:browser` on every push (`.github/workflows/verify.yml`), and
`npm run verify:reference` when the recordings or their tools change and once a week (`.github/workflows/original.yml`).

New expectation data is recorded from the original (pixels, state, random requests) and from the tag's frozen controller (clock, presentations, speaker requests), never regenerated from the candidate: add the tape to
the registry, record it with `capture.mjs` in a disposable tag clone, merge the new keys, and confirm that
no existing record changed.

## Replay tapes

`npm run test:scenes` runs the rules replays alone with the karate tape. The [Chromium suite](../../tests/browser-e2e/README.md) drives the shipped page through a Stage 1 fight worth 225 points, exit and restart, a 22-column walk across the skyline, and menu-selected walks and attacks on Stages 2 and 3.

GitHub Actions runs `npm run verify` and the Chromium suite on every push and pull request, and the reference run when the recordings or their tools change, once a week, and by hand (`.github/workflows/original.yml`).

Each [controller replay](../../tests/replays/scenarios.mjs) records its starting state and the frame of every key press or release. All ten streets have opening and ending coverage in both graphics modes. The routes exercise attacks, mutually exclusive bomb and extra-life drops, death, checkpoint restart, the time bonus and the order of later levels, including Level 10 looping to variant 6.

| Ending route           | Starting conditions                                                                                                                                                         |
| ---------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Streets 1, 2 and 3     | Play from the title and menu through the street and into its successor.                                                                                                     |
| Streets 4, 5, 7 and 10 | Start at a saved checkpoint and play the remaining encounters and street transition.                                                                                        |
| Streets 6, 8 and 9     | Start at a checkpoint. At a recorded frame, mark the spawn schedule complete in both implementations. The player must clear the remaining encounter and scroll to the exit. |

The [ending tapes](../../tests/replays/ending-routes.mjs) identify each setup and expected arrival frame. Input-only clears from the opening cover streets 4 to 10 (earning their checkpoints; the clear of street 9 loses one life on purpose), and death-and-continue tapes cover all ten streets, including restarts from checkpoints 1 and 2.

The [coverage matrix](replay-coverage-matrix.md) is generated from the registry and lists every tape and gap; [compatibility results](compatibility.md) state what each recording proves. A separate [street 6 replay](../../tests/karate-followup.test.mjs) checks a running jump, the karate follow-up and the subsequent checkpoint restart.

The tests check every live actor and player state, the sequence of random draws, timed presentations and speaker requests against [fixed observations](../../tests/replays/observations.json). State and random choices come from the original routines. Timed audio and presentations come from the restored TypeScript baseline.

Failures identify the route, graphics mode and frame or interval.

To add coverage, record a tape with an explicit entry state. [Adding a tape](../../tools/reference/observations/README.md#adding-a-tape) lists the steps, from the route search to the counts in the docs, and what fails if one is skipped. For a tape of the original's own 23, the evidence checkout's `node tests/replays/capture-original.mjs --capture <scenario-id>` gives the independent CGA and EGA observations, and the same tape and random draws on the accepted timing baseline give presentations and sound.

Tapes added after the tag are recorded by [the observation tools](../../tools/reference/observations/README.md), using keys found by the [route search](../../tools/reference/route-search). The pixels, the state and the random requests of a recording are the original's (read from the DOS machine); its clock, presentations and speaker requests are the tag's TypeScript controller's, because the DOS timing and speaker are analog (compatibility.md, "What each recording proves"). Check the changed behavior in both modes before accepting new expected values.
