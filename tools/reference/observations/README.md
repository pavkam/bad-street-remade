# Reference observations, version 1

## Adding a tape

A tape is a recorded route plus what the original did on it. Every step names what turns red if it
is skipped. Needs the evidence checkout (see Reproduce below); nothing recorded earlier changes.

1. **Find the keys.** An input-only route comes from the [route search](../route-search/README.md)
   (`beam-segment.mjs`), which drives the original, not the game. A route with a given entry state
   needs no search.
2. **Register the tape** in [`tests/replays/ending-routes.mjs`](../../../tests/replays/ending-routes.mjs):
   an entry of `openingClears` (an input-only clear from the opening) or `deathContinues` (a lost life
   and the restart), which become `openingClearRoutes` and `deathRoutes`; `scenarios.mjs` spreads them
   and `tests/replays/opening-clears.mjs` hands them to the recorder. (`routes` holds the tag's own
   tapes, which the tag's recorder made; do not add to it.) The fields are described at the top of that
   file. A tape that must assert something at a frame (a checkpoint, a heart) gets a line in
   [`landmarks.mjs`](../../../tests/replays/landmarks.mjs). Without a registration the recorder does not
   know the tape.
3. **Record it on the original:** `node tools/reference/observations/capture.mjs "$TAG_ROOT" <id> > <id>.json`.
   The output is `{ version, records, random }`: `records` holds `<id>/cga` and `<id>/ega`, `random`
   holds the original's accepted random requests for `<id>`. `capture.mjs` writes nothing into the
   repository: it prints.
4. **Add the keys** of `records` to `tests/replays/observations.json` and `random.<id>` to
   `tests/replays/random.json`. Nothing does this for you. From the repository root, this adds keys and
   stops with an error if one exists (an existing recording is never replaced), then formats both files:

   ```sh
   node -e '
   const fs = require("node:fs");
   const file = process.argv[1];
   const capture = JSON.parse(fs.readFileSync(file, "utf8"));
   const add = (path, entries) => {
     const data = JSON.parse(fs.readFileSync(path, "utf8"));
     const target = path.endsWith("observations.json") ? data.records : data;
     for (const [key, value] of Object.entries(entries)) {
       if (key in target) throw new Error(path + " already has " + key);
       target[key] = value;
     }
     fs.writeFileSync(path, JSON.stringify(data, null, 2) + "\n");
   };
   add("tests/replays/observations.json", capture.records);
   add("tests/replays/random.json", capture.random);
   ' <id>.json
   npx prettier --write tests/replays/observations.json tests/replays/random.json
   ```

   Skipped: `coverage-matrix.test.mjs` fails ("has no random tape" or "no observation"), and the replay
   of the tape fails for want of a recording.

5. **Regenerate the matrix:** `node tests/replays/coverage-matrix.mjs --write`. Skipped:
   `coverage-matrix.test.mjs` fails and prints this command.
6. **Update the counts** in [`docs/compatibility.md`](../../../docs/compatibility.md) (tapes, recordings,
   intervals, frames). Skipped: `doc-facts.test.mjs` fails and names the number it found.
7. **Check:** `npm run verify:candidate` replays every tape in both profiles against the recordings.
   The locked reference run (`npm run verify:reference`) is for the lead.

A tape that presents more than 6,000 frames needs the bound raised; see "Evidence revision" below.

[The recorded intervals](../../../tests/replays/observations.json) contains 720 SHA-256 intervals: 638 cover all 23 tagged tapes in CGA
and EGA (19,872 gameplay frames) and 82 cover the candidate-side tape `clear-4` (2,588 frames, see below). Each record is keyed by `tape-id/profile`. The last interval
of a tape may be shorter than 32 frames.

## Reproduce

Use Node 22.18 or later and a disposable clone at `dos-verification-v1`
(`30da342def0e045a49adff4ea7f76b03e1b8fe8d`). In that clone run `npm ci`,
`npm run build:reference` and `npm run build`. Those commands use the tag's own package lock,
original-instruction generator, TypeScript build and assets. With those dependencies installed and
outputs built, the reader runs offline. From the checkout containing this reader, run the following
commands with `TAG_ROOT` set to the absolute path of the disposable clone.

```sh
node tools/reference/observations/capture.mjs "$TAG_ROOT" > /tmp/badstr-observations.json
node -e "require('node:assert/strict').deepEqual(require('/tmp/badstr-observations.json'), require('./tests/replays/observations.json'))"
node --test tools/reference/observations/projection.test.mjs
```

Pass a tape ID as the last argument to capture both profiles of one tape. The module also exports
`captureObservations(referenceRoot, scenarioId?)`, returning the same `{version, records}` object.
Per-route legacy checks go to stderr. Before loading game code, the reader checks the tag commit,
compares tracked build and replay inputs with `HEAD`, and verifies the seven original SHA-256 values
in the tag's decompiled/executable.json. The tagged test suite can write its production report
under docs/verification in the disposable clone.

## Sources and units

**Gameplay.** A worker observes `createSceneReference().readVideo()` in the unchanged tagged
tests/replays/capture-original.mjs (in the tag). The recorder calls it at instruction 0658 after a render at
7AE7 and handles keyboard-interrupt revisits. Its checks retain the accepted x86 random requests
at 0082, ordered state, raw 16,384-byte CGA banks and 64,000 EGA color indices. The seven originals,
input routes, entry writes and scripted end-of-wave overrides all come from the tag.

- `pixels` hashes 320 × 200 opaque RGBA bytes in scanline order for **every** completed stage frame.
  Each CGA bank contributes 100 rows of 80 bytes. Its trailing 192 bytes are outside the picture.
  The decoder reads the current BIOS ink selection and background. EGA uses the original bus's
  four-plane pixel indices and live palette registers with the frozen browser's RGBI mapping.
- `state` hashes one UTF-8 JSON object and a newline per stage frame. Its key order is
  `level, checkpoint, lives, clearFramesRemaining, activePlayer, scorePoints, timeSeconds, worldColumn, actors`.
  The level is the content variant, checkpoint starts at zero, and the active player starts at one.
  The clear countdown is in stage updates and is `null` while inactive. Score is in points decoded
  from three low-first packed decimal pairs. Time is in seconds from the three HUD digits.
  The world column includes the 40-column background prefill.
- `actors` lists occupied pool slots in increasing slot order. Each object has keys
  `slot, kind, health, sceneX, sceneY, facing, heightOffset, spriteFrame`. The slot starts at zero.
  The names in `kind` correspond to the tag's 20 entity roles. Health is in game stamina units.
  The integral movement origin `sceneX` wraps over 512 units before drawing and `sceneY` is the
  integral actor height coordinate. `facing` is `left` or `right`. The lane-derived body offset
  `heightOffset` preserves the original 36BA result (called `animationFrame` in the frozen game).
  `spriteFrame` is the rendered image's absolute content ID, including blank images, or `null`
  for an uninitialized frame.

**Presentation and sound.** The native controller, decoder, page presenter and tape driver are
also built from the tag. Its `src` tree is `2eca8771bbf6550bc25c9c1f12b8cef3febf75fd`, identical
to the pinned modernization baseline `a55f40de62648f5ed3aea9fcebfba6ae82557192`. The tagged
controller tests attribute the prior timing baseline to `f1023d8b409e09e1298b783e226eb503a7eacb9f`.
The reader reproduces the existing clock, packed-presentation and speaker fixtures on 22 tapes.
The karate follow-up's older fixture covers state, gameplay pixels and RNG only. Its clock,
presentations and audio here are **new recordings from the frozen native controller**. Its 879th
stage frame occurs at tick 1126 in both profiles.

- `tick` is the injected nominal 18 Hz clock at the final stage frame of an interval.
- `presentations` hashes JSON `[tick,width,height]`, a newline, then the RGBA bytes of every
  `BrowserGame.present` call that reaches `putImageData`, in call order. The Node canvas stand-in
  receives the frozen presenter's actual `ImageData`. It checks dimensions and destination (0,0).
  The 640 × 200 publisher splash and both 320 × 200 title frames also match the tag's independent
  Chromium Canvas goldens. At each completed gameplay frame, the last Canvas output is hashed
  again and compared with the original x86 gameplay RGBA interval.
- `audio` hashes the frozen speaker requests in call order, each as JSON plus newline. The events
  are `[tick,"tone",frequencyHz]`, `[tick,"noise",durationMilliseconds]` and `[tick,"silence"]`.

All interval digests use standard base64 SHA-256 and start fresh after the numbered frame. The first
interval includes startup presentations and sound. The original and native tape drivers keep their
unmodified bodies. The worker redirects just their scene/controller imports to two forwarding
factories, which observe calls while running the tagged factories underneath.

The focused tests change the CGA padding, the last pixel on each bank, an EGA palette entry, an
actor position, a presentation tick and the order of same-tick sound requests.

The [opening-screen check](opening.mjs) reads the original video memory at the two waits for keyboard input or timeout. It checks the 640 × 200 monochrome splash and the full 320 × 200 title in each profile against the same RGBA hashes used in Chromium.

## Evidence revision: presentation bound of the tag controller

The tag's timing controller (`tests/replays/controller.mjs` at `dos-verification-v1`) stops a replay after 2,500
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

## Candidate-side tapes (opening clears)

The tag knows only its own 23 tapes, so tapes added later live in the candidate
([`tests/replays/opening-clears.mjs`](../../../tests/replays/opening-clears.mjs)) and are recorded on the
same unmodified original by [`extra.mjs`](extra.mjs). The reader injects them without changing the
tag: it repeats the tagged recorder's procedure (instruction addresses 0E84, 05B9, 0082, 7AE7 and 0658,
the same key delivery and entry writes, the same state and raw-video interval digests) through the tag's
scene reference, and supplies their first-entry fields to the tag's frozen native controller through
[`native-entry.mjs`](native-entry.mjs). The native controller must reproduce the original's state and
pixels exactly; its clock, presentations and speaker requests are new recordings, as for the karate
follow-up. `random.json` and `observations.json` only gained keys; the 23 tagged records are untouched.

**`clear-4`.** A complete Level 4 clear from the street's opening to the Level 5 transition: entry
variant 3 complete and stage counter 3 (the writes of `opening-4`), then 642 controller edges. Level 5
opens at stage frame 1286 in both profiles with all five lives, after earning the checkpoints at frames
368 and 850 and clearing the waves through world columns 150, 185 and 225. The tape runs eight frames
past arrival like the other ending tapes (1,294 frames, 41 intervals per profile, 103 accepted random
requests, identical in CGA and EGA). The keys were found by a beam search that drove the original
itself (not the candidate) through a state snapshot, so that the original's own random stream decided
every encounter; see the commit that added the tape for the recorded search parameters.

**`clear-8`.** A complete Level 8 clear from the opening to Level 10 (the progression's successor): entry variant 9
(the writes of `opening-8`), 1,960 controller edges, successor at stage frame 1,707 in both profiles with all five
lives, checkpoints earned at frames 354 and 1,214 (tape 1,715 frames). Found by
`tools/reference/route-search/beam-segment.mjs` driving the original in three segments from the opening, so its random
stream is continuous: the opening to the final karate trio, a re-search from frame 440 that keeps stamina high through the
karate pair (column 141) and the final scalper, and a re-search from the trio at stamina 7.

**`clear-9` clears Level 9 with one life lost.** It is not a no-death clear. Entry variant 7 (the writes of `opening-9`),
4,222 controller edges, checkpoints earned at frames 810 and 1,838, the life lost at frame 2,300 (the player idles after
checkpoint 2 until the stamina bar empties), after which the street restarts at checkpoint 2 with full stamina and a fresh
stage clock; successor (variant 8) at stage frame 4,224 with four lives, tape 4,232 frames. Found by
`tools/reference/route-search/beam-segment.mjs` (`ALLOWLOSS=1` continues a search after a respawn) in segments from the
opening: a draw-count reward (`DRAWW`) made the first scalper offer a heart (stamina 4 to 10 at frame 1,134), the fatty and
gorilla fights at column 195 earned checkpoint 2, and the final stretch was searched from the respawn. The recording reader
raises the tag controller's presentation bound to 6,000 because this tape presents about 4,200 frames.

Capture it with the same command as above (`node tools/reference/observations/capture.mjs "$TAG_ROOT" clear-4`).
The tagged tapes' limit of fewer than 2,500 presentations per replay is not reached (1,294 frames).
