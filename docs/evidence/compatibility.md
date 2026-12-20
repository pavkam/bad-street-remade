# Compatibility results

The game began as a reconstruction of the DOS original, and was checked frame by frame against recordings
of it until its play matched on every recorded tape. Those recordings, the DOS tools and the graphics modes
they were made in (CGA and EGA) served only to reach that point. Since 2026-12-17 the game is checked
against **a baseline of its own** (`tests/replays/baseline.json`), first written from a run that matched
the DOS recordings on every tape (commit f1d06093). The Git tag `dos-verification-v1` keeps the
original files, the recordings and the tools.

## What is checked

Use the [focused gameplay tests](../verifying-gameplay.md) for changes to a move, matchup, street or camera. `npm run test:recordings` retains the historical full pictures, actor lifecycles, fights, props and allocation traces as a separate comparison. Their inputs and recorded expectations are unchanged.

- **Gameplay tapes**: all 46 tapes of the [coverage matrix](replay-coverage-matrix.md) have a baseline
  (998 intervals of 32 frames, 31,294 gameplay frames). A tape is a starting state, key presses at
  given frames and the random draws the game is fed (`tests/replays/random.json`). For every 32 frames
  the baseline holds a digest of the game's state in its own terms (street, restart point, stage, lives,
  score, clock, world column; each actor's kind, health, position, facing, floor row and pose name), the
  clock tick and the speaker requests, and per tape the sound frame by frame. `npm run test:scenes` and
  `npm run verify` replay them all.
- **Pictures** are not part of the baseline: the streets and sprites are repainted, and the drawing is
  tested on stand-in pictures (`tests/adapters/stand-in-artwork.mjs`) and in the browser suite.
- **The page in Chromium**: `npm run test:e2e:browser`.

## Changing the baseline

The baseline changes only for an approved change of play, in a commit of its own whose diff shows which
tapes moved: `node tools/baseline/write-baseline.mjs --replace` (without `--replace` it refuses to
write over the file). A failing replay names the tape, the frame interval and what differed.

## Approved departures from the original

Where the game shows or scores something other than the original on purpose, it is listed here, with the
date of the approval; every other difference is a bug. A departure has its own test table, and the rest
of what it touches stays pinned.

- **Sprite movement** (requested 2026-12-20). A held drawing now travels with the unit's origin
  and foot line until its own deadline. [Motion Studio](../authoring-units.md) samples both
  directions, including the player's heel plant at 500 ms. Compared with `5298406a`, 24,109 of
  45,321 displayed frames changed across 84 journeys. All matched outside the street area.
  The updated pose tables keep the same anchors, dimensions, hurt boxes and drawing order.
  The screen recordings keep the inputs, frame counts and game state intervals.

- **Title and pause menus** (requested 2026-12-19). Arrows, Enter and pointer input operate
  the [menus](../gameplay/modes.md). Escape suspends play until the player resumes or leaves.
  [Pause tests](../../tests/pause-menu.test.mjs) compare every frame with uninterrupted
  play through a stage card, opening scroll and fight. The existing display recordings changed
  on the title menu and where it slides away during demo entry. The new pause recording
  covers settings, help, the standings, cancelling an exit and resuming.

- **Animated street sprites** (requested 2026-12-19). The [cast and projectiles](../art-direction.md#the-street-cast)
  have 232 drawings for the original 116 pictures. A pose can change drawings between turns.
  The HUD covers the crown of the jumping gorilla on street 8, where the crown previously
  overlapped the bottom four rows of the panel. The [animation tests](../../tests/sprite-animation.test.mjs)
  check the jump, the timing of the first punch, independent arrivals and drawing changes during a hold.
  After a Chromium replay of the walk, grab and jump, `4b5732d2` recorded the seven affected
  visual fixtures with `tools/baseline/write-baseline.mjs`. Compared with `7ab78e80`, 288 of
  1,225 stand-in pictures changed. In the 22 screen routes only the runs of identical pictures
  changed. The 9,609 renders kept the same counts, inputs and game state intervals. The pose
  tables gained animation data and retained every original geometry value.

- **Animated scoreboard** (requested 2026-12-19). The [HUD](../art-direction.md#the-scoreboard-has-teeth)
  shows stamina as teeth and lives as spare shorts. Idle poses, impacts and the fuse move on play
  updates. This breaks up some runs of identical pictures that the screen fixtures call holds.
  For example, in the menu's `table-fire` case the dog closes its mouth and the spark goes out on
  render 513. The street stays identical through render 514. Against `4dc95eb6`, all 45,310
  presentations in 84 scripted journeys matched outside the HUD (`compare-journeys.mjs` with
  `--random 0 --except 0,0,320,32`).

- **Gorilla arms and Black Belt punches** (2026-12-19). The [extended poses](removed-actor-routines.md#gorilla-arms-and-black-belt-punches)
  draw at the fighter's position and depth. An overlapping fighter can cover the hand.
  An interrupted swing can still land without an arm remaining on screen. Compared with
  `cce7a09c`, 74 of 38,252 sampled screen presentations differed across the 46 tapes.
  The new roster and pose names changed 252 state intervals on 21 tapes. The inputs,
  random draws, clocks and sound requests stayed the same.

- **Thug knife** (2026-12-19). The [knife](removed-actor-routines.md#the-thugs-knife)
  belongs to the fighter. The knife shares his drawing order and disappears when he recoils.
  The former blade row disappears from 223 intervals across 35 tapes. To check the migration,
  replay `f4c02509` with that row omitted only from the observations and compare it with the
  merged game. Keep every other actor, clock tick, random draw and sound request in the comparison.
  The cast, pose, lifecycle and stand-in picture fixtures describe the merged fighter directly.

- **Menu inactivity** (approved 2026-12-18). The demo starts after nine seconds on an unchanged
  menu. This adds three simulation steps to the previous wait at 18 Hz. The demo itself keeps its
  original duration.

- **High-score initials** (approved 2026-12-18). The game accepts the current name after 30 seconds
  without a key. Each key restarts the wait. The original counted 7,968 idle iterations before accepting
  the name. Empty names still become `?`, and Enter and fire still finish the name immediately.

- **Player two's time bonus** (task #734, approved by Alex on 2026-12-16). The score is a plain number.
  In the original an extra life earned inside the stage-end time bonus (fewer than five lives) hands the
  tens addition the tile index of the cell left of the new lives bar: 0x50 for player one, which adds
  5,000 points; 109 (0x6d) for player two, which added 7,300 points and left places above nine, a stray
  glyph, in the score. Both players now get 5,000. Proof: `tests/score-places.test.mjs` compares the game
  with the byte-wise original (`tests/adapters/bcd-score.mjs`) for every score and a spread of awards and
  time bonuses, and for player two in every case outside the corner; the corner is the table in
  `tests/score-places.test.mjs` (57,304 becomes 55,004, 107,304 becomes 105,004,
  114,600 becomes 110,000). The pins `timeBonusOutsideCorner` and `hudScoreDecimal` in
  `tests/fixtures/session-rules.json` hold every row outside the corner (digests computed from commit
  2235a630, before the change). Provenance: the executable's time-bonus loop; the lives redraw and its cell.
- **No joystick in the menu** (task #1397, approved by Alex on 2026-12-16). The original's third option
  switched between KEYBOARD and JOYSTICK, and START was the fourth. The game reads the keyboard only, so the
  option is gone and START is 3. Every replay starts with 3. The game's own options are in
  `tests/live-text.test.mjs`, and `tests/browser-e2e/game.spec.mjs` uses them on the page.
- **Every playthrough starts fresh** (Alex, 2026-12-17). The original had one set of player records and one
  stage clock for as long as it ran, so its demo began with the lives, the turn and the clock the last game
  left, and its menu kept them. A game and a demo now each have a session of their own (`src/game/session.ts`),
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

- **Parts play together** (requested by Alex on 2026-12-18). The original sequencer advanced up to three
  parts. The PC speaker alternated between the first and third and never played the second. The browser
  now plays all supplied parts at once. This restores 18 middle parts in the shipped music and effects.
  It also allows pitches below the old 768-unit cutoff, including the C1 in knockback. A finished part
  goes silent even when other parts continue. Stopping an effect silences all its parts on the next
  tick, including during the pause before music resumes. These are audible differences from the DOS recordings.
  [The score tests](../../tests/audio-effects.test.mjs) compare the restored parts to the archived notes
  step by step. [The browser test](../../tests/browser-e2e/audio.spec.mjs) checks the three opening tones
  together and compares the outer parts in the original speaker order with the recorded timeline.

  This supersedes the earlier removal of the middle parts on the same date. That change preserved the
  speaker requests of 930c3a68 over 7,900,000 ticks because no middle part outlasted the other parts.
  The 23 sound digests in `tests/fixtures/ui-residue.json` were recorded without the middle parts.
  The comparison adapter still omits them for those digests. The recordings remain unchanged.

- **Remade presentation** (requested 2026-12-19). The new launch page, illustrated opening, lobby,
  high scores, stage cards and HUD supersede the earlier centring change for the menu and score title.
  Credits for the original game appear on the title card. Pressing 4 in the lobby opens the standings
  until 1 returns to the menu. The regular demo and ranking sequences keep their existing controls.
  `tests/screen-layout.test.mjs` checks the labels. The browser suite compares full frames with Node
  and checks that browsing preserves the player's choices.

- **The street tracks units directly** (ruled by Alex on 2026-12-18: "the slots were done
  in the DOS game because thats how you did things those days - static array. [...] a street should have
  spawned enemies tracked directly. no need for slots", and, shown that an exact imitation would keep the
  leftovers of the slots, "we should not retain old stuff just to keep compatibility, simplification is
  the key here"). The original kept its units in five fixed records. A unit that came in took the record
  of one that had left, with what that one left in it, and the records were visited by their number.
  The game holds its units in one list in the order they came in
  (`src/playfield/street-units.ts`), and this is what plays differently:
  - **The order of play.** The others play from the newest to the oldest, then the player. The original
    went down the record numbers, where an enemy from the edge took the lowest free record and a thrown
    thing the highest, so the order depended on who had left before. The two agree whenever nobody has
    left since the oldest unit came in. The pictures of the others are drawn in the order they came in,
    the player's on top.
  - **A unit that comes in starts from nothing.** It is seen in the first pose of its kind and on a whole
    world unit. In the original it wore the last pose of the record's previous unit until its own first
    pose was shown, was measured for hits by that pose and by where that unit was last seen, kept the
    part of a world unit that unit had not yet moved, and its blow, hold and target.
  - **The opponent's gauge follows a unit.** It is empty until a fighter is found or struck. The original
    followed a record: at the start of a game the player's own, and after an opponent left, whoever took
    its record.
  - **The street is full at four others**, whoever they are (`GameParameters.street.mostOthers`), as
    before; the player's place is his own.

  Against `231eafa2`, the change of play affected 18 of 45 scenarios. Once those rules were in place,
  switching the storage to a list left all 29,663 measured frames and all 251,335 journey presentations unchanged.
  Comparing the finished game with `1dab1ba1` under the same inputs, 37,822 of 251,335 presentations
  differed across 284 journeys. For example, on street 4 the opponent gauge clears when the fighter leaves.
  These rules describe the remake. The original recordings predate them.

- **Replay routes for the new order of play** (approved 2026-12-18). The replacement keys in
  `84aafb1c` cover `victory`, endings 3, 4, 7 and 8, clears 4, 6, 8, 9 and 10, and the checkpoint
  deaths `death-6-cp1`, `death-10-cp2`, `death-8-deep` and `death-9-deep`. The keys for
  `opening-10`, `ending-1` and `death-1` still work. Their random requests moved, as did the death
  frame on street 1. For all 17 tapes, `tools/baseline/find-route.mjs` takes each old random value
  modulo the requested bound and derives any extra values from the request number. The playback
  checks still require every draw at its recorded frame and bound. Every street has an input-only
  clear. Street 9 still loses one life after earning both checkpoints, then enters street 8 with four lives.

- **The biker leaves on timeout.** During the street 10 search, the checkpoint transition
  could call time on a rider. The shared landing action requested a stance the rider lacks.
  Giving him a stationary pose left both places occupied indefinitely. He now leaves when the
  timeout action starts, freeing room for the next wave. The test in `tests/actors.test.mjs`
  admits a second rider after that transition.

## Known differences, not yet decided by Alex

- **The restart point earned on street 6 after a life lost in the clear delay of street 5 or 10**
  (task #1258). A life lost while the clear delay runs takes the player on to the next street with the
  restart point reached on the one they won, so street 6, which has two restart points, is entered at a
  third: the original plays it from its opening with 80 seconds on the clock, and so does the game. The checkpoint that opening then earns is
  the street's own second point in the game. The original counts on to a fourth point, reading street 7's
  table entries: a later life lost on street 6 restarts there with 60 seconds on the clock, the picture
  from column 62 and the street's script 8 bytes into its second stretch.
