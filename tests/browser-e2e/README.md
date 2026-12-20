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

[punch-lab.spec.mjs](punch-lab.spec.mjs) compares the complete canvas during a jump and after landing. Clicking the ring when a key release goes missing must produce the same pictures as releasing Up. A player who keeps holding Up jumps again. The test also checks spawns, attack changes and restarts.

[game.spec.mjs](game.spec.mjs) checks the splash, title, menu and return from high scores, then plays stage 1 up to a scored strike, quits and restarts; and selects stages 2 and 3 in the menu, walks and attacks. The same moments without the arrow key and without Enter must look different. [panorama.spec.mjs](panorama.spec.mjs) reads the composited screenshot instead of the canvas while the street scrolls.

What the game itself does is checked in Node ([replays](../replays)). No test here reads [baseline.json](baseline.json): it holds what the first browser build showed.

[menu.spec.mjs](menu.spec.mjs) compares the displayed title and pause menus, settings, help, scores, exit confirmation and resumed fight with Node. It checks the yellow selection bar, holds the pause past the demo deadline and clicks menu rows on a resized canvas. [audio.spec.mjs](audio.spec.mjs) also checks the live Web Audio gain when a player uses the switches in both menus.

[hud.spec.mjs](hud.spec.mjs) compares the menu, both player modes on the stage card, scrolling entry and first street. It checks the player panels, clock and enemy bar on Chromium screenshots and compares each complete frame with Node. It also samples the HUD again after resizing the canvas from 960 × 720 to 640 × 480. The PNGs go into the test’s folder under test-results/browser/ for inspection. [The HUD pixel tests](../hud-visual.test.mjs) use stand-in artwork to check every stamina level, blinking digits and the boundary with the street.

## Web Audio

The [playback test](audio.spec.mjs) runs the native graph on Chromium’s silent output so it can finish a buffer on a host without a speaker. It listens to Chromium's native oscillators and noise buffer on the shipped page. The [reference events](audio-controls.json) are the tone frequencies in hertz and impact durations in milliseconds, timestamped in microseconds from Play on the controlled browser clock. The same F2, F1, movement, attack and quit sequence reproduced all 246 audible requests in the pinned `dos-verification-v1` browser build. The test checks all three opening pitches, then selects the outer parts in the original speaker order to compare with the recording. The last six tones reflect the headbutt ([approved departure](../../docs/evidence/compatibility.md#approved-departures-from-the-original)); `tests/pins/sound-departures/sound-departures.mjs` lists them. CGA releases the keys and EGA blurs the window at the same instant.

Both runs check the muted intervals, the 80 ms impact taking over the tone channel, the tone resuming when the native buffer ends, and the audio context closing on quit. Restart creates a new running context. Parameter changes are applied at the current Web Audio time. Device latency depends on the audio output.
