# The remake and what is checked

Bad Street Brawler Remade is its own game, inspired by Bad Street Brawler for DOS. It has its own art, menus and presentation. The [gameplay guide](../gameplay/index.md) and the tests define how it behaves. When a rule changes, change both.

## What is checked

The tests check [specific rules and outcomes](../verifying-gameplay.md). A passing suite demonstrates those behaviors. It cannot establish identical play for every possible input, random choice or browser.

- [Movement and combat](../verifying-gameplay.md#animations) cover drawing changes, facing, travel, attack timing, damage, points, recovery and departure.
- [Street checks](../verifying-gameplay.md#streets) cover the ten scripts, all 26 starting points, capacity and retries, checkpoint restarts and the handoff to the next street. The three initial menu choices also have keyboard-only clears. The other route tests remove opponents explicitly to exercise progression independently of combat.
- [Session checks](../../tests/session-lifecycle.test.mjs) cover death, score entry, the time bonus and demo exits. [Interleaved games](../../tests/session-isolation.test.mjs) must match their independent runs.
- [Camera and shake](../verifying-gameplay.md#camera-and-shake) have separate simulation and rendering tests. [Chromium checks](../../tests/browser-e2e/README.md) compare the current page with Node and assert visible details on the shipped art.
- [Audio data](../../tests/audio-cues/README.md) holds cue and speaker transcripts. The [browser suite](../../tests/browser-e2e/audio.spec.mjs) also checks audible output, sound switches and the return to music.

## How the game behaves

### Presentation and controls

- The opening, menus, score table and HUD follow the [art direction](../art-direction.md). Sprites and projectiles have extra drawings between actions. A held drawing follows the unit's origin and foot line until its deadline. [Motion Studio](../authoring-units.md) shows the transition in both directions. Positions, speeds and hurt boxes are the rules' own.
- A fighter shoved backwards by a blow (a nudge of 10 to 128 units in a turn) is drawn up to 32 units behind the rules' place and eases up to it within about 300 ms (measured in live streets: 270 ms on average), so a knockback slides and settles instead of jumping. Hit boxes stay where the rules put them.
- A swung opponent goes from side to side with the player's hands while both stay where they are (street two and seven's up attack). The turns inside the swing move no origin and the picture is not eased; before, each turn walked the player about 35 units left, and the opponent stayed on one side. An enemy grabbed from behind is lined up with the hands like any other, and the closing throw goes to the side the player ends up facing. A swing begun within 24 units of the right limit of the player's walk first steps in, so that the edge does not pull the player away from the opponent.
- The street camera rises with the player during a jump, beneath the fixed HUD. [The camera tests](../../tests/gameplay/camera.test.mjs) cover the follow and its return to the street. The HUD clips the street even during a jump or shake.
- The [HUD](../art-direction.md#the-scoreboard-has-teeth) animates teeth, portraits, spare lives and the clock fuse during play. A repaint leaves their state unchanged.
- The page opens straight into the game; sound starts with the first key press or tap. Attack is Enter, Numpad 5 or either Control key. The [title and pause menus](../gameplay/modes.md) accept arrows, Enter, Control and pointer input. Escape pauses a game and can resume it. The shortcut for starting play is 3. [Pause checks](../../tests/pause-menu.test.mjs) cover a stage card, opening scroll and fight.
- The demo begins after nine seconds on an unchanged title menu. [Initials](../../tests/high-score-exit.test.mjs) are accepted after 30 seconds without input. A key restarts that wait. Empty names become `?`.
- The game is for one player. It has no two-player mode, turns or second score.
- The player and enemies make frequent [small talk](../gameplay/units/objects.md#small-talk) in speech bubbles the original did not have. It is picture only, and [its tests](../../tests/chatter.test.mjs) play seeded streets with it and without.
- Every [playthrough](../../src/game/session.ts) has its own player record and clock. A demo has no lives. The menu retains its choices and the game retains the high-score table.

### Encounters and scoring

- [Live units](../../src/playfield/street-units.ts) act from newest to oldest, followed by the player. A fresh arrival starts with its own pose, movement, partner and hit state. An opponent bar follows the selected unit and clears when it leaves. The roster allows four units besides the player. A free place can still be too small for an enemy to enter.
- The [Thug's knife](removed-actor-routines.md#the-thugs-knife), [Gorilla arms and Black Belt punches](removed-actor-routines.md#gorilla-arms-and-black-belt-punches) draw with their owners. Their hits keep the shared weapon limit and order of contact. The fighter's depth determines whether another fighter can cover the hand.
- Since 2026-12-21 the gorilla's banana flies at 162 units a second and falls 5 to 8 rows an update, where it flew at 270 and fell 6 to 18. It was on screen for about a fifth of a second, too short to be seen or dodged. A player some 80 to 120 units away is now hit at every fall rate, and one right under the throw is passed over.
- Since 2026-12-21 a throwing gorilla (streets seven and nine) also throws between walks: the first walk that leaves the player 66 to 170 units away ends in a throw, and later ones do one time in four. Before, a patrolling gorilla only threw until its first leap. So does the gorilla that walks in to open street nine. The gorillas of streets two and four never throw.
- Since 2026-12-22 the Biker waits out of the picture for 0.6 seconds after he has run the player down. Before, he could be back 1 to 7 turns after the player stood up. A [test](../../tests/gameplay/biker-return.test.mjs) checks that the player gets at least 0.3 seconds on his feet.
- Since 2026-12-22 the Thug has drawings of his own for standing: on both feet with the knife low where he stops before and between cuts, and with the blade up where he waits for the player, breathing once a second. Before, he stood frozen on a step of his walk or of his swing. He is struck where he was and his timing is the same; a [test](../../tests/gameplay/thug-stand.test.mjs) covers the drawings.
- Since 2026-12-22 Granny's quickest swings of the purse, those held for a single turn, show one drawing each. Since 2026-12-19 they had shown two, each for half a turn: at the start and end of a wind-up, and about a second into the show-off.
- Since 2026-12-22 a small-talk bubble stays over the spot on the street where it was said, rising, while its speaker walks on; before, it went along with the speaker. It shrinks away at the end where it used to blink, and a bubble of Granny's or the bulldog's no longer cuts one off, which could leave it on screen for a single picture.
- Since 2026-12-22 the Thug carries one head through his walk and his thrust. Three of the six steps had a bigger head than the other three, so it swelled and shrank as he walked, and it grew from the first drawing of the thrust to the last; all of them now carry the head of the other steps. His feet land where they did and he is struck where he was; a [test](../../tests/thug-head.test.mjs) covers the head.
- A [timed-out Biker](../../tests/actors.test.mjs) leaves immediately. Keeping a stationary rider in both places could block every later rider on street ten.
- An extra life awarded during the time bonus adds 5,000 points. [The score tests](../../tests/score-places.test.mjs) cover it.
- Losing a life during the clear delay of street five or ten can carry a third checkpoint into street six, which only has two. Street six then reopens at the beginning with 80 seconds, and the next checkpoint earned there is its own second point. [Clear-delay tests](../../tests/clear-delay-death.test.mjs) cover it.

### Music and effects

The [music rules](../gameplay/music/index.md) and [effect rules](../gameplay/music/effects.md) describe playback.

- Since 2026-12-23 a life or a heart plays a struck fanfare, and the overhead throw a phrase after the original's cue 2. The original's award chord is kept with the retired scores. The gorilla's arms, the bulldog's steps and leap, and the player spun round by the Black Belt have sounds the original did not have.
- Since 2026-12-21 the fighting sounds are synthesized percussion that mixes over the theme, replacing the pitched speaker effects. The player's jump, Granny turning, her purse and the award chord keep their pitched scores (the jump was briefly percussion on 2026-12-21 and went back at the owner's request). The retired scores are kept as [test evidence](../../tests/audio-cues/retired-cues/index.mjs), where the recordings still check the sequencer. [The percussion tests](../../tests/percussion.test.mjs) check that each sound renders the same every time, without a click, and that none is dropped. Later that day every effect became a [recording](../../src/sounds/README.md#scores-and-recordings) of its score. The pitched ones start at once instead of sliding out of the theme's notes.
- Since 2026-12-21 the theme keeps playing under every sound and the impact. [The music rules](../gameplay/music/index.md#what-happens-during-a-fight) describe it. The sequencer evidence still plays one sound at a time, as the speaker did.
- Since 2026-12-21 sound priorities only set loudness. The DOS game had one speaker and chose between sounds; here every request sounds to its end, and a [cue of higher priority turns down](../gameplay/music/index.md#what-happens-during-a-fight) the music and the cues under it while it rings. The DOS granny was silent while showing off her purse, and her whistle ended where the purse hit; here every swing of the show-off and the flight jingles, and the whistle plays out.
- Punch, headbutt and knockback can interrupt the theme in the sequencer evidence.
- Each effect starts with its own pitch and vibrato, whatever played before it.
- Cancelling an effect before its first step leaves the theme uninterrupted.
- An extra life can start the fanfare again after it ends. Earning another life during the fanfare leaves the current one playing.
- All supplied parts play together. Low pitches such as C1 in knockback are supported and each finished part falls silent. [The score tests](../../tests/audio-effects.test.mjs) cover the parts.
- The street theme plays at 112 BPM, down from 128 since 2026-12-21, in the game and Punch Lab. The [clock setting](../../src/parameters.ts) scales the 135 BPM score while preserving its pitches. Effects play at their written tempo. The [browser checks](../../tests/browser-e2e/audio.spec.mjs) compare the same pre-impact notes at that speed.
- The 417 ms opening delay applies only once. The browser continues the saved phrase as soon as the last effect part ends or fades.
- A successful headbutt requests a shake and an impact burst on the frame the player's head moves forward. The [Thug tests](../../tests/thug.test.mjs) check one swish for each knife stroke.

## History

The game began as a reconstruction that was compared with recordings of the DOS original. The Git tag `dos-verification-v1` preserves the DOS inputs, tools and research. Commit `f1d06093` marks the first browser comparison after matching the sampled DOS routes. Commit `6cb2f9bd` retains the last complete set of gameplay recordings, comparison scripts and coverage matrix. The [removal log](removed-actor-routines.md) records why individual routines left the runtime. Historical paths in that log refer to the revisions being discussed.

Some tests still compare parts of the game with recorded DOS data. They first take back the places where the game differs: the [single-speaker adapter](../../tests/adapters/recorded/recorded-sound.mjs) keeps the recorded instrument slots, written notes, tempo and delay.
