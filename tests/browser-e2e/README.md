# Chromium gameplay replay

From the repository root, install the locked npm dependencies and the matching headless browser.

```sh
npm ci
npx playwright install chromium --only-shell
npm run test:e2e:browser
```

On a Linux host that also needs Chromium's system libraries, use `npx playwright install --with-deps chromium --only-shell` for the install step. The test command builds the production bundle, starts the project's HTTP server on an ephemeral loopback port and loads the shipped `index.html`. Playwright writes failure screenshots to test-results/browser/.

## The page against the game in Node

A test plays the page: Playwright seeds `Math.random` before the page loads, pauses the browser clock before Play, sends keyboard events and advances the timers. `PlayedPage` ([page.mjs](page.mjs)) notes after how many shown pictures each key came, and the SHA-256 of the canvas's pixels at the moments the test looks. [node-game.mjs](node-game.mjs) then plays the shipped game in Node with the same random numbers and the same keys at the same pictures, and every picture seen on the page must be the one shown there. Nothing is recorded, so new artwork changes both sides.

[game.spec.mjs](game.spec.mjs) goes through the splash, the title and the menu, plays stage 1 up to a scored strike, quits and restarts; and selects stages 2 and 3 in the menu, walks and attacks. The same moments without the arrow key and without Enter must look different. [panorama.spec.mjs](panorama.spec.mjs) reads the composited screenshot instead of the canvas while the street scrolls.

What the game itself does against the original is checked in Node ([replays](../replays)). No test here reads [baseline.json](baseline.json): it holds what the first browser build showed, and the recorder of the original (`tools/reference/observations/`) compares the original's own title and splash with it.

## Web Audio

The [playback test](audio.spec.mjs) listens to Chromium's native oscillator and noise buffer on the shipped page. The [reference events](audio-controls.json) are the tone frequencies in hertz and impact durations in milliseconds, timestamped in microseconds from Play on the controlled browser clock. The same F2, F1, movement, attack and quit sequence reproduced all 246 audible requests in the pinned `dos-verification-v1` browser build. The game gives the same ones but for the last six tones, where the strike forward is now heard ([approved departure](../../docs/evidence/compatibility.md#approved-departures-from-the-original)); `tests/pins/sound-departures/sound-departures.mjs` lists them. CGA releases the keys and EGA blurs the window at the same instant.

Both runs check the muted intervals, the 80 ms impact taking over the tone channel, the tone resuming when the native buffer ends, and the audio context closing on quit. Restart creates a new running context. Parameter changes are applied at the current Web Audio time. Device latency depends on the audio output.
