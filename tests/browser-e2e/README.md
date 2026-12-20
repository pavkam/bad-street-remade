# Chromium gameplay replay

From the repository root, install the locked npm dependencies and the matching headless browser.

```sh
npm ci
npx playwright install chromium --only-shell
npm run test:e2e:browser
```

On a Linux host that also needs Chromium's system libraries, use `npx playwright install --with-deps chromium --only-shell` for the install step. The test command builds the production bundle, starts the project's HTTP server on an ephemeral loopback port and loads the shipped `index.html`. Playwright writes failure screenshots to test-results/browser/.

## The page against the game in Node

A test plays the page: Playwright seeds `Math.random` before the page loads, pauses the browser clock before Play, sends keyboard events and advances the timers. `PlayedPage` ([page.mjs](page.mjs)) notes after how many shown pictures each key came, and the SHA-256 of the canvas's pixels at the moments the test looks. [node-game.mjs](node-game.mjs) then plays the shipped game in Node with the same random numbers and the same keys at the same pictures. For intermediate pictures the test also records the time of the browser refresh and replays its position in that turn. Node draws at the requested resolution and compares the complete image. Nothing is recorded, so new artwork changes both sides.

[punch-lab.spec.mjs](punch-lab.spec.mjs) compares the complete canvas during a jump and after landing. Clicking the ring when a key release goes missing must produce the same pictures as releasing Up. A player who keeps holding Up jumps again. The test also checks spawns, attack changes and restarts. Sound Check plays a hit and a held strike over the same theme, releases the loop and saves the edited bend and waveform with the original notes.

[game.spec.mjs](game.spec.mjs) checks the splash, title, menu and return from high scores, then plays stage 1 up to a scored strike, quits and restarts; and selects stages 2 and 3 in the menu, walks and attacks. The same moments without the arrow key and without Enter must look different. [panorama.spec.mjs](panorama.spec.mjs) reads the composited screenshot instead of the canvas while the street scrolls.

What the game itself does is checked in Node ([replays](../replays)). No test here reads [baseline.json](baseline.json): it holds what the first browser build showed.

[menu.spec.mjs](menu.spec.mjs) compares the displayed title and pause menus, settings, help, scores, exit confirmation and resumed fight with Node. It checks the yellow selection bar, holds the pause past the demo deadline and clicks menu rows on a resized canvas. [audio.spec.mjs](audio.spec.mjs) also checks the live Web Audio gain when a player uses the switches in both menus.

[hud.spec.mjs](hud.spec.mjs) compares the menu, both player modes on the stage card, scrolling entry and first street. It checks the player panels, clock and enemy bar on Chromium screenshots and compares each complete frame with Node. It also samples the HUD again after resizing the canvas from 960 × 720 to 640 × 480. The PNGs go into the test’s folder under test-results/browser/ for inspection. [The HUD pixel tests](../hud-visual.test.mjs) use stand-in artwork to check every stamina level, blinking digits and the boundary with the street.

## Web Audio

The [playback test](audio.spec.mjs) observes Chromium’s native oscillators on the shipped page. The [reference events](audio-controls.json) record 246 tone and impact requests from the archived browser build, timestamped in microseconds on the controlled clock. The test checks the three opening pitches, then projects the outer parts onto the original speaker order. The last six tones include the [headbutt](../pins/sound-departures/sound-departures.mjs).

The test checks the bend into the headbutt, both mute switches, the 80 ms impact taking over, restoration of the most recent tones, and audio cleanup on quit and restart. A separate offline render measures the impact’s attack, tail and silence at 44.1 and 48 kHz. The timestamps compare requests. The browser handles the waveform, pitch bends and device latency.
