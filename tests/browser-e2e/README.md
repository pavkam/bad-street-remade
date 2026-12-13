# Chromium gameplay replay

From the repository root, install the locked npm dependencies and the matching headless browser.

```sh
npm ci
npx playwright install chromium --only-shell
npm run test:e2e:browser
```

On a Linux host that also needs Chromium's system libraries, use `npx playwright install --with-deps chromium --only-shell` for the install step. The test command builds the production bundle, starts the project's HTTP server on an ephemeral loopback port and loads the shipped `index.html`. Playwright writes failure screenshots to `.analysis/browser-e2e/`.

## Acceptance reference

The reference in [baseline.json](baseline.json) comes from the unchanged production sources at commit `f1023d8b409e09e1298b783e226eb503a7eacb9f` running in Playwright 1.66.0's Chromium headless shell. Each SHA-256 covers the full row-major RGBA pixel buffer read back from Canvas. The publisher splash is 640 × 200. All subsequent samples are 320 × 200.

Each case starts in a fresh browser context. Playwright seeds `Math.random` before the page loads, pauses the browser clock before Play, then delivers keyboard events and advances timers by the intervals in [game.spec.mjs](game.spec.mjs). The run goes through the title, changes the menu from one player to two and back, and starts Stage 1. The player walks right, strikes the first opponent, and scores 225 points. Ctrl-X ends the session and Restart restores the splash. Two additional runs per graphics mode withhold Right or Enter, checking that the walking and attack pixels change at the same simulated time.

These samples cover one Stage 1 interaction in CGA and EGA under a controlled clock in Chromium. The fixture tracks browser behavior across revisions. Original-instruction comparisons and audio verification have separate suites.
