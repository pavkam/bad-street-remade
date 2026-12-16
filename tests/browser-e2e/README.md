# Chromium gameplay replay

From the repository root, install the locked npm dependencies and the matching headless browser.

```sh
npm ci
npx playwright install chromium --only-shell
npm run test:e2e:browser
```

On a Linux host that also needs Chromium's system libraries, use `npx playwright install --with-deps chromium --only-shell` for the install step. The test command builds the production bundle, starts the project's HTTP server on an ephemeral loopback port and loads the shipped `index.html`. Playwright writes failure screenshots to test-results/browser/.

## Acceptance reference

The reference in [baseline.json](baseline.json) comes from the unchanged production sources at commit `f1023d8b409e09e1298b783e226eb503a7eacb9f` running in Playwright 1.66.0's Chromium headless shell. Each SHA-256 covers the full row-major RGBA pixel buffer read back from Canvas. The publisher splash is 640 × 200. All subsequent samples are 320 × 200.

Each case starts in a fresh browser context. Playwright seeds `Math.random` before the page loads, pauses the browser clock before Play, then delivers keyboard events and advances timers by the intervals in [game.spec.mjs](game.spec.mjs). The run goes through the title, changes the menu from one player to two and back, and starts Stage 1. The player walks right, strikes the first opponent, and scores 225 points. Ctrl-X ends the session and Restart restores the splash. Two additional runs per graphics mode withhold Right or Enter, checking that the walking and attack pixels change at the same simulated time.

## Menu-selected stages 2 and 3

The additional recordings in [selected-streets.json](selected-streets.json) came from the shipped page and browser bundle built in a clean `dos-verification-v1` checkout at `30da342def0e045a49adff4ea7f76b03e1b8fe8d`. Both the capture and CI drive [the same keyboard route](selected-streets.mjs) in Playwright 1.66.0's Chromium headless shell. The [controller replay clock](../replays/clock.mjs) supplies integer ticks. Chromium advances to absolute deadlines at 18 Hz.

Starting from Play, the menu appears at tick 117. Press 1 once for stage 2 or twice for stage 3, allowing 6 ticks per selection. Press 4, sample the announcement 9 ticks later and the first street 108 pictures after the key (the recorded page showed them in 108 ticks). Hold Left on stage 2 or Right on stage 3 for 16 ticks, add Enter for 7 ticks, then release both controls and advance 9 ticks. Every sample includes the full 320 × 200 Canvas. The street sample also checks the brick wall or park fence at (4,116). Player head pixels on row 100 mark the walk from x=134 to 95 on stage 2 and x=139 to 161 on stage 3, followed by the stage 3 attack at x=185.

The [camera calibration](../replays/camera.md) covers every reachable checkpoint, including both scroll speeds, encounter holds, hit shake and street ends in both graphics profiles.

## The "STAGE n" card

The recorded pages held the card 30 pictures; the original holds it 25 and the game does too ([stage cards recorded on the original](../fixtures/stage-cards.json)). No recorded picture changed for it: the tests wait the five pictures (`FROZEN_CARD_EXTRA_FRAMES`) in the menu before they choose the stage and five less at the card, so the street, the walk and the attack come at the recorded moments. The game then shows 103 pictures from the choice to the sampled street of stages 2 and 3, the recorded page 108.

## Web Audio

The [playback test](audio.spec.mjs) listens to Chromium's native oscillator and noise buffer on the shipped page. The [reference events](audio-controls.json) are the tone frequencies in hertz and impact durations in milliseconds, timestamped in microseconds from Play on the controlled browser clock. The same F2, F1, movement, attack and quit sequence reproduced all 246 audible requests in the pinned `dos-verification-v1` browser build. CGA releases the keys and EGA blurs the window at the same instant.

Both runs check the muted intervals, the 80 ms impact taking over the tone channel, the tone resuming when the native buffer ends, and the audio context closing on quit. Restart creates a new running context. Parameter changes are applied at the current Web Audio time. Device latency depends on the audio output.
