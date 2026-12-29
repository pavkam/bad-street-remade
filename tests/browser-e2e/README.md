# Chromium checks

From the repository root, install the locked npm dependencies and the matching headless browser.

```sh
npm ci
npx playwright install chromium --only-shell
npm run test:e2e:browser
```

On a Linux host that also needs Chromium's system libraries, use `npx playwright install --with-deps chromium --only-shell` for the install step. The test command builds the production bundle, starts the project's HTTP server on an ephemeral loopback port and loads the shipped `index.html`. Playwright writes failure screenshots to test-results/browser/.

## The page against the game in Node

[PlayedPage](page.mjs) seeds the random source before the page loads and uses a controlled browser clock. It tracks keyboard events, the number of pictures shown and the canvas pixels at each observation. The [Node runner](node-game.mjs) uses the same keys, random choices and display times, including intermediate refreshes. The two sides compare the complete current image. This catches browser integration issues while allowing the artwork to evolve.

[punch-lab.spec.mjs](punch-lab.spec.mjs) compares the complete canvas during a jump and after landing. Clicking the ring when a key release goes missing must produce the same pictures as releasing Up. A player who keeps holding Up jumps again. The test also checks spawns, attack changes and restarts. It opens the lab from the game by each of its ways, leaves it by the link and by the keys, and checks that the game then stays. It plays sounds in the moments they are made for, checks that recordings start with the pictures and that none does with the sound off, lets go of a held strike and saves the edited level and waveform with the original notes.

[game.spec.mjs](game.spec.mjs) checks the menu the page opens on and the keyboard return from the demo and high scores, then plays stage 1 up to a scored strike, quits and restarts. It also selects stages 2 and 3 in the menu, walks and attacks. The same moments without the arrow key and without Enter must look different. [panorama.spec.mjs](panorama.spec.mjs) reads the composited screenshot instead of the canvas while the street scrolls.

Independent [gameplay checks](../../docs/verifying-gameplay.md) exercise the underlying rules. For a new browser case, also assert a visible result such as a highlight, a changed score or a stationary HUD during a shake.

[menu.spec.mjs](menu.spec.mjs) compares the displayed title and pause menus, settings, help, scores, exit confirmation and resumed fight with Node. It checks the yellow selection bar, holds the pause past the demo deadline and clicks menu rows on a resized canvas. It clicks the cat that links to the source, on the page and inside a frame, and expects the repository in a new tab. [keys.spec.mjs](keys.spec.mjs) turns through the sets of keys on the Controls page, picks a key and compares each picture with Node. It expects the choice to survive a reload and Quit, and Ctrl with a letter of its set to stay with the game. [audio.spec.mjs](audio.spec.mjs) also checks the live Web Audio gain when a player uses the switches in both menus.

[hud.spec.mjs](hud.spec.mjs) compares the menu, the stage card, scrolling entry and first street. It checks the player and leader panels, clock and enemy bar on Chromium screenshots and compares each complete frame with Node. It also samples the HUD again after resizing the canvas from 960 × 720 to 640 × 480. The PNGs go into the test’s folder under test-results/browser/ for inspection. [The HUD pixel tests](../hud-visual.test.mjs) use stand-in artwork to check every stamina level, blinking digits and the boundary with the street.

[share.spec.mjs](share.spec.mjs) checks that the high scores survive a reload, that Granny shares the best one by key, click and share sheet, and that the page has its icons, its picture for other sites and its public address. [viewport.spec.mjs](viewport.spec.mjs) checks loading, the canvas at several window sizes, sound that waits for the first key and shortcuts that stay with the browser.

[lurker-page.spec.mjs](lurker-page.spec.mjs) and [promenade-page.spec.mjs](promenade-page.spec.mjs) build pages of their own from [the examples](../../examples) and play them. [motion.spec.mjs](motion.spec.mjs) opens the offline viewer of [Motion Studio](../../tools/README.md#motion-studio).

## Web Audio

[sound-fingerprints.spec.mjs](sound-fingerprints.spec.mjs) plays every cue offline through the shipped synthesizer and sink and compares it with [the committed fingerprints](../sound-fingerprints/). Rewrite them only with `npm run sounds:update`.

[live-sound.spec.mjs](live-sound.spec.mjs) plays the shipped game at its own speed on [the small streets of live-sound/](live-sound/page.mjs) and meters every cue: each one asked for starts and lasts as long as it does alone, the music and the lower cues are turned down and come back, nothing but the tune is generated and the granny jingles on every swing she shows off. It takes about two minutes and runs last.

The [playback test](audio.spec.mjs) observes Chromium’s native oscillators on the shipped page. The test checks the three opening pitches, then every pitch of all three parts up to the headbutt and the time between them, against what the [score](../../src/sounds/street-theme.ts) gives at the speed of the game.

The test checks both mute switches, the short burst at contact, the later edge impact, music resumption and audio cleanup on quit and restart. A separate offline render measures the impact’s attack, tail and silence at 44.1 and 48 kHz. The timestamps compare requests. The browser handles the waveform and device latency. The test also decodes every recording with the browser's own decoder and compares it with what the page reads.
