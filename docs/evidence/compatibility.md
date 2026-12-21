# Compatibility with the original

The DOS reconstruction used recorded play to compare the original with the browser game. That work established the behavior on the sampled routes. The remake now checks [specific rules and outcomes](../verifying-gameplay.md). A passing suite demonstrates those behaviors. It cannot establish identical play for every possible input, random choice or browser.

## What is checked

- [Movement and combat](../verifying-gameplay.md#animations) cover drawing changes, facing, travel, attack timing, damage, points, recovery and departure.
- [Street checks](../verifying-gameplay.md#streets) cover the ten scripts, all 26 starting points, capacity and retries, checkpoint restarts and the handoff to the next street. The three initial menu choices also have keyboard-only clears. The other route tests remove opponents explicitly to exercise progression independently of combat.
- [Session checks](../../tests/session-lifecycle.test.mjs) cover alternating players, death, score entry, the time bonus and demo exits. [Interleaved games](../../tests/session-isolation.test.mjs) must match their independent runs.
- [Camera and shake](../verifying-gameplay.md#camera-and-shake) have separate simulation and rendering tests. [Chromium checks](../../tests/browser-e2e/README.md) compare the current page with Node and assert visible details on the shipped art.
- [Audio evidence](../../tests/audio-cues/README.md) retains the independent cue and speaker data. The [browser suite](../../tests/browser-e2e/audio.spec.mjs) also checks audible output, sound switches and the return to music.

## Approved departures from the original

### Presentation and controls

- The remade opening, menus, score table and HUD follow the [art direction](../art-direction.md). Sprites and projectiles have extra drawings between actions. Since December 20, 2026 a held drawing follows the unit's origin and foot line until its deadline. [Motion Studio](../authoring-units.md) shows the transition in both directions. Positions, speeds and hurt boxes are the rules' own. A fighter shoved backwards by a blow (a nudge of 10 to 128 units in a turn) is drawn up to 32 units behind the rules' place and eases up to it within about 300 ms (measured in live streets: 270 ms on average), so a knockback slides and settles instead of jumping. Hit boxes stay where the rules put them. The HUD clips the street even during a jump or shake.
- The street camera rises with the player during a jump, beneath the fixed HUD, where the original street stays still. This remake feature was added on December 20, 2026 and approved on December 21, 2026. [The camera tests](../../tests/gameplay/camera.test.mjs) cover the follow and its return to the street.
- The [HUD](../art-direction.md#the-scoreboard-has-teeth) animates teeth, portraits, spare lives and the clock fuse during play. A repaint leaves their state unchanged.
- The [title and pause menus](../gameplay/modes.md) accept arrows, Enter and pointer input. Escape pauses a game and can resume it. The original joystick selector is gone. The shortcut for starting play is 3. [Pause checks](../../tests/pause-menu.test.mjs) cover a stage card, opening scroll and fight.
- The demo begins after nine seconds on an unchanged title menu. [Initials](../../tests/high-score-exit.test.mjs) are accepted after 30 seconds without input. A key restarts that wait. Empty names become `?`.
- Every [playthrough](../../src/game/session.ts) has its own players and clock. A demo has no lives or active turn. The menu retains its choices and the game retains the high-score table.

### Encounters and scoring

- [Live units](../../src/playfield/street-units.ts) act from newest to oldest, followed by the player. The original traversed fixed slots. A fresh arrival starts with its own pose, movement, partner and hit state. An opponent bar follows the selected unit and clears when it leaves. The roster allows four units besides the player. A free place can still be too small for an enemy to enter.
- The [Thug's knife](removed-actor-routines.md#the-thugs-knife), [Gorilla arms and Black Belt punches](removed-actor-routines.md#gorilla-arms-and-black-belt-punches) draw with their owners. Their hits keep the shared weapon limit and order of contact. The fighter's depth determines whether another fighter can cover the hand.
- A [timed-out Biker](../../tests/actors.test.mjs) leaves immediately. Keeping a stationary rider in both places could block every later rider on street ten.
- An extra life awarded during the time bonus adds 5,000 points for either player. The second player's original award could add 7,300 and leave an invalid score digit. [The score tests](../../tests/score-places.test.mjs) compare ordinary cases with the original packed arithmetic and isolate the corrected cases. This was approved on December 16, 2026 in task #734.

### Music and effects

The [sound departure tests](../../tests/sound-departures.test.mjs) isolate four changes approved on December 17, 2026.

1. Punch, headbutt and knockback can interrupt the theme. Their original priority left them inaudible during music.
2. Each effect starts with its own pitch and vibrato. A preceding knockdown no longer leaves a tone in the lift, purse or recovery.
3. Cancelling an effect before its first step leaves the theme uninterrupted.
4. An extra life can start the fanfare again after it ends. Earning another life during the fanfare leaves the current one playing.

Since December 18, all supplied parts play together. The original PC speaker alternated the outer parts and skipped the middle one. The remake restores 18 middle parts, supports low pitches such as C1 in knockback and silences each finished part. See [the score tests](../../tests/audio-effects.test.mjs) and [music rules](../gameplay/music/index.md).

The street theme plays at 128 BPM in the game and Punch Lab. The [clock setting](../../src/parameters.ts) scales the 135 BPM score while preserving its pitches. Effects play at their written tempo. The speaker comparisons still use the recorded tempo. The [browser checks](../../tests/browser-e2e/audio.spec.mjs) compare the same pre-impact notes at the new speed.

The 417 ms opening delay applies only once. The browser continues the saved phrase as soon as the last effect part ends or fades. The remake adds a fourth part to knockback, both knife strokes, the held strike and knockdown. These parts carry the falling grab accent, the knife’s answer and the low notes between pulses. The [single-speaker adapter](../../tests/adapters/recorded/recorded-sound.mjs) keeps the original three instrument slots, full written notes and historical delay for the archived comparisons. The [live score tests](../../tests/effect-scores.test.mjs) check the immediate return and the [Thug tests](../../tests/thug.test.mjs) check hits and repeated swipes.

A successful headbutt now requests a shake and an impact burst on the frame the player's head moves forward. The player releases the sustained cue when that pose ends or is cancelled. These timing and feedback choices are adjustments for this remake.

## Known difference

Losing a life during the clear delay of street five or ten can carry a third checkpoint into street six, which only has two. Both versions reopen street six at the beginning with 80 seconds. When the player next earns a checkpoint, the remake uses street six's own second point. The original advanced to a fourth entry in the next street's data. A later death could then restart with 60 seconds at column 62, eight bytes into the second stretch. [Clear-delay tests](../../tests/clear-delay-death.test.mjs) cover the remake's behavior. The historical difference remains open as task #1258.

## Historical evidence

The Git tag `dos-verification-v1` preserves the DOS inputs, tools and research. Commit `f1d06093` marks the first browser comparison after matching the sampled DOS routes. Commit `6cb2f9bd` retains the last complete set of gameplay recordings, comparison scripts and coverage matrix before the cleanup. The [removal log](removed-actor-routines.md) records why individual routines left the runtime. Historical paths in that log refer to the revisions being discussed.
